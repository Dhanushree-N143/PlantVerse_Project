import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function AccountMenu() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    const onClick = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, []);

  const initial = user ? user.name.trim().charAt(0).toUpperCase() : "?";
  const since = user && new Date(user.plantParentSince || user.createdAt)
    .toLocaleDateString(undefined, { month: "short", year: "numeric" });

  function handleLogout() {
    logout();
    toast("Logged out.");
    setTimeout(() => navigate("/"), 500);
  }

  return (
    <div className="account-wrap" ref={wrap}>
      <button className="avatar-btn" type="button" aria-haspopup="true" aria-expanded={open} title="Account"
              onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>
        <span>{initial}</span>
      </button>
      <div className={`account-panel ${open ? "open" : ""}`} role="menu">
        {user ? (
          <>
            <div className="account-head">
              <div className="account-avatar">{initial}</div>
              <div>
                <p className="account-name">{user.name}</p>
                <p className="account-email">{user.email}</p>
              </div>
            </div>
            <dl className="account-stats">
              <div><dt>Favourites</dt><dd>{user.favorites?.length ?? 0}</dd></div>
              <div><dt>Member since</dt><dd>{since}</dd></div>
            </dl>
            <Link className="account-link" to="/plants?view=favorites" onClick={() => setOpen(false)}>View favourite plants</Link>
            <Link className="account-link" to="/community?view=mine" onClick={() => setOpen(false)}>Your community posts</Link>
            <button className="account-link account-logout" type="button" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <div className="account-guest">
              <p>You're browsing as a guest.</p>
              <p className="account-sub">Log in to save favourites and post in the community.</p>
            </div>
            <Link className="account-link account-login" to="/">Log in / Register</Link>
          </>
        )}
      </div>
    </div>
  );
}
