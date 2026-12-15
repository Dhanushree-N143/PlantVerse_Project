import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import PlantImage from "../components/PlantImage.jsx";

const QUESTIONS = [
  { key: "light", label: "How much light does your space get?", options: [["low", "Low (dim room)"], ["medium", "Medium"], ["bright", "Bright, indirect"], ["direct sun", "Direct sun"]] },
  { key: "experience", label: "How experienced are you?", options: [["beginner", "Beginner"], ["some experience", "Some experience"], ["expert", "Expert"]] },
  { key: "pets", label: "Any pets at home?", options: [["no pets", "No pets"], ["cats or dogs", "Cats or dogs"]] },
  { key: "effort", label: "How much care will you give?", options: [["very low", "As little as possible"], ["moderate", "A moderate amount"], ["i love fussing", "I love fussing"]] },
];

export default function Matchmaker() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [answers, setAnswers] = useState({});
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => { document.title = "PlantVerse — Plant Matchmaker"; }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try { setResult(await api.recommend({ ...answers, notes })); }
    catch (err) { toast(err.message); }
    finally { setBusy(false); }
  }

  async function addToGarden(slug) {
    try { await api.addToGarden(slug); toast("Added to your garden!"); } catch (err) { toast(err.message); }
  }

  if (!loading && !user) {
    return (
      <div className="ai-gate card">
        <h1>PLANT MATCHMAKER 💚</h1>
        <p>Answer four quick questions and AI will pick the plants from our catalogue that suit your home and lifestyle.</p>
        <Link className="btn-primary" to="/">Log in to find your match</Link>
      </div>
    );
  }

  const complete = QUESTIONS.every((q) => answers[q.key]);
  return (
    <>
      <h1>PLANT MATCHMAKER 💚</h1>
      <p className="ai-lede">Tell us about your home and we'll find your perfect plant.</p>

      <form className="card matchmaker-form" onSubmit={submit}>
        {QUESTIONS.map((q) => (
          <fieldset key={q.key}>
            <legend>{q.label}</legend>
            <div className="choice-row">
              {q.options.map(([value, label]) => (
                <button type="button" key={value} className={`choice ${answers[q.key] === value ? "selected" : ""}`}
                        aria-pressed={answers[q.key] === value} onClick={() => setAnswers((a) => ({ ...a, [q.key]: value }))}>{label}</button>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="field">
          <label htmlFor="mmNotes">Anything else? (space, goals — optional)</label>
          <textarea id="mmNotes" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. a small desk plant that helps me relax" />
        </div>
        <button className="btn-primary" disabled={!complete || busy}>{busy ? "Finding your matches…" : "Find my plants"}</button>
      </form>

      {result && (
        <>
          <div className="section-title"><h2>Your matches</h2></div>
          <p className="ai-lede">{result.intro}</p>
          <div className="match-grid">
            {result.matches.map(({ plant, score, reason }, i) => (
              <article className="card plant-card match-card fade-up" key={plant.slug}>
                <div className="match-rank">#{i + 1}</div>
                <div className="thumb"><PlantImage plant={plant} /></div>
                <div className="body">
                  <h3>{plant.name.toUpperCase()}</h3>
                  <div className="score-bar" aria-label={`${score}% match`}><span style={{ width: `${score}%` }}></span></div>
                  <p className="score-label">{score}% match</p>
                  <p>{reason}</p>
                  <div className="result-actions">
                    <Link className="btn-secondary" to={`/care-guide/${plant.slug}`}>Care guide</Link>
                    <button className="btn-ghost" onClick={() => addToGarden(plant.slug)}>+ My garden</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
