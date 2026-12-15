import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { resizeImage } from "../lib/image.js";

const HEALTH = {
  healthy: ["Healthy", "ok"],
  minor_issues: ["Minor issues", "soon"],
  needs_attention: ["Needs attention", "today"],
  critical: ["Critical", "overdue"],
};

export default function PlantDoctor() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [photo, setPhoto] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [added, setAdded] = useState(false);
  const fileRef = useRef(null);
  const camRef = useRef(null);

  useEffect(() => { document.title = "PlantVerse — Plant Doctor"; }, []);
  useEffect(() => { if (user) api.diagnoses().then(setHistory).catch(() => {}); }, [user]);

  async function pick(file) {
    if (!file) return;
    try {
      setPhoto(await resizeImage(file));
      setResult(null);
      setAdded(false);
    } catch (err) { toast(err.message); }
  }

  async function analyse() {
    setBusy(true);
    setResult(null);
    try {
      const r = await api.diagnose({ image: photo.base64, mediaType: photo.mediaType, note });
      setResult(r);
      setAdded(false);
      api.diagnoses().then(setHistory).catch(() => {});
    } catch (err) { toast(err.message); }
    finally { setBusy(false); }
  }

  async function addToGarden() {
    try {
      await api.addToGarden(result.identified.catalogSlug);
      setAdded(true);
      toast("Added to your garden!");
    } catch (err) { toast(err.message); }
  }

  if (!loading && !user) {
    return (
      <div className="ai-gate card">
        <h1>PLANT DOCTOR 🩺</h1>
        <p>Snap a photo of any plant to identify it and diagnose problems like yellow leaves, pests or overwatering.</p>
        <Link className="btn-primary" to="/">Log in to use Plant Doctor</Link>
      </div>
    );
  }

  const [healthLabel, healthClass] = HEALTH[result?.health] || [];
  return (
    <>
      <h1>PLANT DOCTOR 🩺</h1>
      <p className="ai-lede">Upload or take a photo of a plant — AI will identify it and check its health. Works best with a clear, well-lit close-up of the affected leaves.</p>

      <div className="doctor-grid">
        <div className="card doctor-upload">
          <div className={`drop-zone ${photo ? "has-photo" : ""}`}>
            {photo ? <img src={photo.dataUrl} alt="Your plant" /> : <div><span className="drop-emoji">📷</span><p>No photo yet</p></div>}
            {busy && <div className="scan-line" aria-hidden="true"></div>}
          </div>
          <div className="doctor-buttons">
            <button className="btn-secondary" onClick={() => fileRef.current.click()}>Choose photo</button>
            <button className="btn-secondary" onClick={() => camRef.current.click()}>Take photo</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
            <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
          </div>
          <div className="field">
            <label htmlFor="docNote">Anything we should know? (optional)</label>
            <textarea id="docNote" value={note} maxLength={400} onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. I water weekly and it sits near a west window." />
          </div>
          <button className="btn-primary" style={{ width: "100%" }} disabled={!photo || busy} onClick={analyse}>
            {busy ? "Examining your plant…" : "Diagnose my plant"}
          </button>
        </div>

        <div className="doctor-result">
          {!result && !busy && <div className="card ai-placeholder"><p>Your diagnosis will appear here.</p></div>}
          {busy && <div className="card ai-placeholder"><span className="typing"><i></i><i></i><i></i></span><p>The Plant Doctor is taking a close look…</p></div>}
          {result && (result.notAPlant ? (
            <div className="card result-card"><h2>Hmm, that doesn't look like a plant</h2><p>{result.summary}</p><p>Try another photo with the plant clearly in frame.</p></div>
          ) : (
            <div className="card result-card fade-up">
              <div className="result-head">
                <div>
                  <h2>{result.identified?.name}</h2>
                  <p className="muted">Identification confidence: {result.identified?.confidence}</p>
                </div>
                <span className={`status-chip ${healthClass}`}>{healthLabel}</span>
              </div>
              <p>{result.summary}</p>

              {result.issues?.length > 0 && (<>
                <h3>What I found</h3>
                <ul className="issue-list">
                  {result.issues.map((i, k) => (
                    <li key={k}><span className={`sev ${i.severity}`}>{i.severity}</span>
                      <div><b>{i.problem}</b><br /><span className="muted">Likely cause: {i.likelyCause}</span></div></li>
                  ))}
                </ul>
              </>)}
              {result.actions?.length > 0 && (<><h3>What to do</h3><ol className="plain-list">{result.actions.map((a, k) => <li key={k}>{a}</li>)}</ol></>)}
              {result.prevention?.length > 0 && (<><h3>Prevent it next time</h3><ul className="plain-list">{result.prevention.map((a, k) => <li key={k}>{a}</li>)}</ul></>)}

              <div className="result-actions">
                {result.identified?.catalogSlug && (<>
                  <Link className="btn-secondary" to={`/care-guide/${result.identified.catalogSlug}`}>Open care guide</Link>
                  <button className="btn-secondary" disabled={added} onClick={addToGarden}>{added ? "In your garden ✓" : "Add to my garden"}</button>
                </>)}
                <button className="btn-ghost" onClick={() => window.dispatchEvent(new CustomEvent("plantbot:ask", { detail: { text: `My ${result.identified?.name} was diagnosed with: ${result.summary} Can you explain what to do first?` } }))}>
                  Ask PlantBot a follow-up
                </button>
              </div>
              <p className="disclaimer">AI diagnosis is a helpful guess, not a guarantee. For toxic plants or serious problems, consult a local nursery or specialist.</p>
            </div>
          ))}
        </div>
      </div>

      {history.length > 0 && (
        <>
          <div className="section-title"><h2>Recent checkups</h2></div>
          <div className="history-list">
            {history.map((h) => (
              <div className="card history-item" key={h.id}>
                <span className={`status-chip ${(HEALTH[h.health] || [])[1] || ""}`}>{(HEALTH[h.health] || ["–"])[0]}</span>
                <b>{h.plantName}</b>
                <span className="muted">{new Date(h.createdAt).toLocaleDateString()}</span>
                <p>{h.summary}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
