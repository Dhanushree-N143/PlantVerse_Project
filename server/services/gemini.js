// Minimal Google Gemini (Generative Language API) client — no SDK needed.
// The API key stays on the server. Exposes the same small interface the routes use:
//   aiEnabled, aiModel, complete, streamCompletion, parseJSON, AiError
const baseUrl = () => process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

// Model names change often. GEMINI_MODEL is tried first; if Google reports a model as
// not found for your key, the next candidate is tried automatically.
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen"];
let workingModel = null;

const candidates = () =>
  [...new Set([workingModel, process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))];

export const aiEnabled = () => Boolean(process.env.GEMINI_API_KEY);
export const aiModel = () => candidates()[0];

export class AiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

/* ---- request building ------------------------------------------------------------ */
function toContents(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: typeof m.content === "string"
      ? [{ text: m.content }]
      : m.content.map((b) => b.type === "image"
          ? { inlineData: { mimeType: b.source.media_type, data: b.source.data } }
          : { text: b.text }),
  }));
}

function buildBody({ system, messages, maxTokens, json }) {
  return JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: toContents(messages),
    generationConfig: {
      // Gemini "thinking" models spend part of this budget on reasoning, so leave generous headroom.
      maxOutputTokens: maxTokens * 3 + 2048,
      ...(json ? { responseMimeType: "application/json" } : {}),
    },
  });
}

/** Sends the request, moving on to the next candidate model if one is "not found". */
async function send(method, opts, signal) {
  if (!aiEnabled()) throw new AiError("AI features aren't configured. Add GEMINI_API_KEY to server/.env.", 503);
  const body = buildBody(opts);
  let lastRes = null;
  for (const model of candidates()) {
    let res;
    try {
      res = await fetch(`${baseUrl()}/v1beta/models/${model}:${method}`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body,
        signal,
      });
    } catch (err) {
      if (signal?.aborted) return null;
      throw new AiError("Couldn't reach the AI service.", 502);
    }
    if (res.status !== 404) {
      if (res.ok) workingModel = model;
      return res;
    }
    console.error(`Gemini model "${model}" not found for this key — trying the next one.`);
    lastRes = res;
  }
  return lastRes;
}

async function failFrom(res) {
  let detail = "", status = "";
  try { const e = (await res.json())?.error; detail = e?.message || ""; status = e?.status || ""; } catch { /* ignore */ }
  console.error(`Gemini API ${res.status} ${status}: ${detail}`);
  if (/api key not valid|API_KEY_INVALID/i.test(detail) || res.status === 401)
    throw new AiError("The AI key on the server was rejected. Check GEMINI_API_KEY.", 502);
  if (res.status === 403) throw new AiError("This API key isn't allowed to use Gemini. Check the key's permissions in Google AI Studio.", 502);
  if (res.status === 404) throw new AiError("None of the configured Gemini models are available to this key. Set GEMINI_MODEL to a model listed in Google AI Studio.", 502);
  if (res.status === 429) throw new AiError("The free AI quota is used up for now. Try again in a minute — or tomorrow if the daily limit was reached.", 503);
  if (status === "FAILED_PRECONDITION") throw new AiError("Gemini isn't available for this key (region or billing setup). See the server log.", 502);
  if (res.status === 400) throw new AiError("The AI service rejected the request. See the server log for details.", 502);
  if (res.status >= 500) throw new AiError("The AI service is busy right now. Please try again shortly.", 503);
  throw new AiError("The AI service had a problem. Please try again.", 502);
}

/* ---- response reading -------------------------------------------------------------- */
function textOf(data) {
  const cand = data?.candidates?.[0];
  // skip "thought" parts (the model's internal reasoning summaries)
  return (cand?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join("");
}

function blockedError(data) {
  const reason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason;
  if (reason === "SAFETY" || reason === "PROHIBITED_CONTENT" || data?.promptFeedback?.blockReason)
    return new AiError("The AI couldn't answer that one. Try rephrasing your question.", 502);
  return null;
}

/** One-shot completion → returns the text. Pass json:true to force a JSON reply. */
export async function complete({ system, messages, maxTokens = 1200, json = false }) {
  const res = await send("generateContent", { system, messages, maxTokens, json }, AbortSignal.timeout(60_000));
  if (!res.ok) await failFrom(res);
  const data = await res.json();
  const text = textOf(data);
  if (!text) throw blockedError(data) || new AiError("The AI returned an empty answer. Please try again.", 502);
  return text;
}

/** Streaming completion → calls onText(chunk) for every piece of text. */
export async function streamCompletion({ system, messages, maxTokens = 1000 }, onText, signal) {
  const res = await send("streamGenerateContent?alt=sse", { system, messages, maxTokens }, signal);
  if (!res) return; // aborted by the client
  if (!res.ok) await failFrom(res);

  const decoder = new TextDecoder();
  let buffer = "";
  let gotText = false;
  let lastData = null;
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true }).replace(/\r\n/g, "\n");
    const events = buffer.split("\n\n");
    buffer = events.pop();
    for (const evt of events) {
      const line = evt.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;
      let data;
      try { data = JSON.parse(line.slice(5).trim()); } catch { continue; }
      lastData = data;
      if (data.error) {
        console.error("Gemini stream error:", JSON.stringify(data.error));
        throw new AiError("The AI service had a problem. Please try again.", 502);
      }
      const text = textOf(data);
      if (text) { gotText = true; onText(text); }
    }
  }
  if (!gotText) throw blockedError(lastData) || new AiError("The AI returned an empty answer. Please try again.", 502);
}

/** Pulls the first JSON object out of a model reply (tolerates code fences / stray prose). */
export function parseJSON(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new AiError("The AI returned an unexpected answer. Please try again.", 502);
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new AiError("The AI returned an unexpected answer. Please try again.", 502);
  }
}
