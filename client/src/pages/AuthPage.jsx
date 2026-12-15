import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { LeafIcon } from "../components/Icons.jsx";

const REMEMBER_KEY = "plantverse_remember";

/* Uses the browser's Constraint Validation API, same messages as the original. */
function messageFor(input) {
  const v = input.validity;
  if (v.valid) return "";
  if (v.valueMissing) return "This field is required.";
  if (v.typeMismatch && input.type === "email") return "Enter a valid email address.";
  if (v.tooShort) return `Needs at least ${input.minLength} characters.`;
  if (v.patternMismatch) return input.dataset.patternHint || "Format looks wrong.";
  return "Please check this field.";
}

function Field({ label, id, error, ...props }) {
  return (
    <div className={`field ${error ? "invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={error !== undefined ? "touched" : ""} {...props} />
      <p className="error-msg">{error}</p>
    </div>
  );
}

export default function AuthPage() {
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [rememberedEmail, setRememberedEmail] = useState("");

  useEffect(() => {
    document.title = "PlantVerse — Login";
    try { setRememberedEmail(localStorage.getItem(REMEMBER_KEY) || ""); } catch { /* storage blocked */ }
  }, []);

  const validateInput = (input) => {
    const msg = messageFor(input);
    setErrors((e) => ({ ...e, [input.name]: msg }));
    return !msg;
  };
  const fieldHandlers = {
    onBlur: (e) => validateInput(e.target),
    onInput: (e) => { if (errors[e.target.name]) validateInput(e.target); },
  };
  const validateForm = (form) =>
    [...form.querySelectorAll(".field input")].map(validateInput).every(Boolean);

  async function handleLogin(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!validateForm(form)) return toast("Please fix the highlighted fields.");
    const email = form.email.value.trim();
    try {
      if (form.remember.checked) localStorage.setItem(REMEMBER_KEY, email);
      else localStorage.removeItem(REMEMBER_KEY);
    } catch { /* storage blocked */ }
    setBusy(true);
    try {
      await login(email, form.password.value, form.remember.checked);
      toast("Welcome back! Redirecting…");
      setTimeout(() => navigate("/home"), 700);
    } catch (err) {
      toast(err.message);
      setBusy(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const form = e.currentTarget;
    let valid = validateForm(form);
    if (form.password.value !== form.confirmPassword.value) {
      setErrors((er) => ({ ...er, confirmPassword: "Passwords do not match." }));
      valid = false;
    }
    if (!valid) return toast("Please fix the highlighted fields.");
    setBusy(true);
    try {
      const data = Object.fromEntries(new FormData(form));
      await register(data);
      toast("Account created! Logging you in…");
      setTimeout(() => navigate("/home"), 700);
    } catch (err) {
      if (err.errors) setErrors((er) => ({ ...er, ...err.errors }));
      toast(err.message);
      setBusy(false);
    }
  }

  const switchTo = (m) => { setErrors({}); setMode(m); };

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <div className="blob"></div>
        <div className="tagline fade-up">
          <span className="brand"><LeafIcon className="leaf-icon floating" fill="currentColor" />PlantVerse</span>
          <h2>Your green companion, for a better tomorrow.</h2>
          <p>Discover plants, learn to care for them, and swap tips with a community of growers just like you.</p>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card fade-up">
          {mode === "login" ? (
            <div className="form-panel">
              <h1>LOGIN <LeafIcon className="" width="26" height="26" /></h1>
              <p className="auth-sub">Welcome back!</p>
              <form onSubmit={handleLogin} noValidate autoComplete="on" key={rememberedEmail}>
                <Field label="Username / Mail ID" id="loginEmail" name="email" type="email" required
                       placeholder="you@example.com" autoComplete="email" defaultValue={rememberedEmail}
                       error={errors.email} {...fieldHandlers} />
                <Field label="Password" id="loginPassword" name="password" type="password" required minLength={6}
                       placeholder="••••••••" autoComplete="current-password" error={errors.password} {...fieldHandlers} />
                <div className="remember-row">
                  <label><input type="checkbox" name="remember" defaultChecked={Boolean(rememberedEmail)} /> Remember me</label>
                  <a className="btn-ghost" href="#" onClick={(e) => { e.preventDefault(); toast("Password reset isn't available yet."); }}>Forgot password?</a>
                </div>
                <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={busy}>
                  {busy ? "Logging in…" : "Login"}
                </button>
              </form>
              <p className="auth-switch">Not already registered? <button type="button" onClick={() => switchTo("register")}>Register here</button></p>
            </div>
          ) : (
            <div className="form-panel">
              <h1>JOIN <LeafIcon className="" width="26" height="26" /></h1>
              <p className="auth-sub">Create your PlantVerse account</p>
              <form onSubmit={handleRegister} noValidate autoComplete="on">
                <Field label="Full Name" id="regName" name="fullname" type="text" required minLength={2}
                       placeholder="Jane Grower" autoComplete="name" error={errors.fullname ?? errors.name} {...fieldHandlers} />
                <Field label="Email" id="regEmail" name="email" type="email" required placeholder="you@example.com"
                       autoComplete="email" error={errors.email} {...fieldHandlers} />
                <Field label="Phone" id="regPhone" name="phone" type="tel" pattern="[0-9+ ]{7,15}"
                       data-pattern-hint="Use digits only, 7–15 characters." placeholder="+91 98765 43210"
                       autoComplete="tel" error={errors.phone} {...fieldHandlers} />
                <div className="field-row">
                  <Field label="Password" id="regPassword" name="password" type="password" required minLength={6}
                         placeholder="••••••••" autoComplete="new-password" error={errors.password} {...fieldHandlers} />
                  <Field label="Confirm" id="regConfirm" name="confirmPassword" type="password" required minLength={6}
                         placeholder="••••••••" autoComplete="new-password" error={errors.confirmPassword} {...fieldHandlers} />
                </div>
                <div className="field">
                  <label htmlFor="regJoined">Plant parent since</label>
                  <input type="date" id="regJoined" name="joined" max={new Date().toISOString().slice(0, 10)} />
                </div>
                <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={busy}>
                  {busy ? "Creating account…" : "Create account"}
                </button>
              </form>
              <p className="auth-switch">Already have an account? <button type="button" onClick={() => switchTo("login")}>Login</button></p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
