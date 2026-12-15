import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, streamChat } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import Markdown from "./Markdown.jsx";

const STORE_KEY = "plantverse_chat";
const GREETING = "Hi! I'm **PlantBot** 🌱 Ask me anything about watering, light, pests, repotting or choosing the right plant.";
const GENERAL_SUGGESTIONS = ["Which plant is best for low light?", "How do I fix an overwatered plant?", "Are my plants safe for cats?"];
const PLANT_SUGGESTIONS = ["How often should I water this plant?", "Why are the leaves turning yellow?", "Does it need fertiliser?"];

const SpeechRecognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function ChatWidget() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const plantSlug = pathname.startsWith("/care-guide/") ? pathname.split("/")[2] : null;

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(STORE_KEY)) || []; } catch { return []; }
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiReady, setAiReady] = useState(true);
  const [listening, setListening] = useState(false);
  const scroller = useRef(null);
  const abortRef = useRef(null);
  const recogRef = useRef(null);

  useEffect(() => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30))); } catch { /* ignore */ } }, [messages]);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [messages, open]);
  useEffect(() => { if (open) api.aiStatus().then((s) => setAiReady(s.enabled)).catch(() => {}); }, [open]);

  const send = useCallback(async (text) => {
    text = text.trim();
    if (!text || busy || !user) return;
    const history = [...messages.filter((m) => m.content), { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    abortRef.current = new AbortController();
    try {
      await streamChat(history, { plantSlug }, (chunk) =>
        setMessages((ms) => ms.map((m, i) => (i === ms.length - 1 ? { ...m, content: m.content + chunk } : m))),
        abortRef.current.signal);
    } catch (err) {
      setMessages((ms) => ms.map((m, i) => (i === ms.length - 1 ? { ...m, content: m.content || err.message, error: true } : m)));
    } finally {
      setBusy(false);
    }
  }, [messages, busy, plantSlug, user]);

  // Other parts of the app can open the chat with a question: window.dispatchEvent(new CustomEvent("plantbot:ask", { detail: { text } }))
  useEffect(() => {
    const onAsk = (e) => { setOpen(true); if (e.detail?.text) send(e.detail.text); };
    window.addEventListener("plantbot:ask", onAsk);
    return () => window.removeEventListener("plantbot:ask", onAsk);
  }, [send]);

  function toggleVoice() {
    if (listening) { recogRef.current?.stop(); return; }
    const r = new SpeechRecognition();
    r.lang = navigator.language || "en-US";
    r.interimResults = false;
    r.onresult = (e) => setInput((v) => (v ? v + " " : "") + e.results[0][0].transcript);
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recogRef.current = r;
    setListening(true);
    r.start();
  }

  function clear() {
    abortRef.current?.abort();
    setMessages([]);
    setBusy(false);
  }

  const suggestions = plantSlug ? PLANT_SUGGESTIONS : GENERAL_SUGGESTIONS;

  return (
    <>
      <button className={`chat-fab ${open ? "hidden" : ""}`} onClick={() => setOpen(true)} aria-label="Open PlantBot chat">
        <span className="chat-fab-icon">🌿</span><span className="chat-fab-label">Ask PlantBot</span>
      </button>

      {open && (
        <section className="chat-panel" role="dialog" aria-label="PlantBot chat">
          <header className="chat-head">
            <div><strong>PlantBot</strong><span className="chat-sub">AI plant-care assistant</span></div>
            <div className="chat-head-actions">
              {messages.length > 0 && <button onClick={clear} title="Clear conversation" aria-label="Clear conversation">↺</button>}
              <button onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
            </div>
          </header>

          <div className="chat-body" ref={scroller} aria-live="polite">
            {!user ? (
              <div className="chat-msg bot"><p>Log in to chat with PlantBot — it can use your garden and favourites to give personal advice.</p>
                <Link className="btn-primary chat-login" to="/" onClick={() => setOpen(false)}>Log in / Register</Link></div>
            ) : !aiReady ? (
              <div className="chat-msg bot error"><p>AI isn't set up on this server yet. Add <code>GEMINI_API_KEY</code> to <code>server/.env</code> and restart the server.</p></div>
            ) : (
              <>
                <div className="chat-msg bot"><Markdown text={GREETING} /></div>
                {messages.map((m, i) => (
                  <div key={i} className={`chat-msg ${m.role === "user" ? "user" : "bot"} ${m.error ? "error" : ""}`}>
                    {m.content ? (m.role === "user" ? <p>{m.content}</p> : <Markdown text={m.content} />) : <span className="typing"><i></i><i></i><i></i></span>}
                  </div>
                ))}
                {messages.length === 0 && (
                  <div className="chat-suggestions">
                    {suggestions.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
                  </div>
                )}
              </>
            )}
          </div>

          {user && aiReady && (
            <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your plants…"
                     maxLength={2000} aria-label="Message PlantBot" />
              {SpeechRecognition && (
                <button type="button" className={`mic ${listening ? "on" : ""}`} onClick={toggleVoice} aria-label="Dictate message">🎤</button>
              )}
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send">➤</button>
            </form>
          )}
          <p className="chat-foot">AI can make mistakes — double-check anything critical.</p>
        </section>
      )}
    </>
  );
}
