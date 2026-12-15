import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import AccountMenu from "./AccountMenu.jsx";
import ChatWidget from "./ChatWidget.jsx";
import { LeafIcon } from "./Icons.jsx";

const AI_LINKS = [
  ["/doctor", "🩺 Plant Doctor"],
  ["/matchmaker", "💚 Plant Matchmaker"],
];

const LINKS = [
  ["/home", "Home"],
  ["/plants", "Plants"],
  ["/care-guide", "Care Guide"],
  ["/garden", "My Garden"],
  ["/community", "Community"],
  ["/about", "About"],
];

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { setMenuOpen(false); setAiOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <header className="site-header">
        <nav className="navbar container">
          <Link className="brand" to="/home"><LeafIcon />PlantVerse</Link>
          <ul className={`nav-links ${menuOpen ? "open" : ""}`}>
            {LINKS.map(([to, label]) => (
              <li key={to}><NavLink to={to}>{label}</NavLink></li>
            ))}
            <li className={`nav-dropdown ${aiOpen ? "open" : ""}`}>
              <button type="button" className={`nav-dd-btn ${AI_LINKS.some(([to]) => pathname.startsWith(to)) ? "active" : ""}`}
                      aria-haspopup="true" aria-expanded={aiOpen} onClick={() => setAiOpen((o) => !o)}>
                ✨ AI Tools <span aria-hidden="true">▾</span>
              </button>
              <ul className="nav-dd-menu">
                {AI_LINKS.map(([to, label]) => <li key={to}><NavLink to={to}>{label}</NavLink></li>)}
              </ul>
            </li>
          </ul>
          <div className="nav-actions">
            <AccountMenu />
            <button className="nav-toggle" aria-label="Toggle menu" onClick={() => setMenuOpen((o) => !o)}>
              <span></span><span></span><span></span>
            </button>
          </div>
        </nav>
      </header>

      <main className="container">
        <Outlet />
      </main>

      <ChatWidget />

      <footer className="site-footer">
        <p>🌿 PlantVerse — Your green companion, for a better tomorrow. &nbsp;|&nbsp; <Link to="/community">Join the community</Link></p>
      </footer>
    </>
  );
}
