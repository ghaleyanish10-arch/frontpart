import { useState } from "react";
import { Menu, X, LogIn, LogOut, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const NAV_LINKS = [
  ["home", "HOME"],
  ["tournaments", "TOURNAMENTS"],
  ["live", "LIVE"],
  ["community", "COMMUNITY"],
];

export default function NavBar({ view, nav }) {
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function handleNav(target) {
    nav(target);
    setIsMenuOpen(false);
  }

  const allLinks = user?.role === "admin"
    ? [...NAV_LINKS, ["admin", "ADMIN"]]
    : NAV_LINKS;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button className="brand" onClick={() => nav("home")}>
          <span className="brand-mark" /> ARENA<span className="accent-text">X</span>
        </button>

        <nav className="nav-links">
          {allLinks.map(([key, label]) => (
            <button
              key={key}
              className={`nav-link ${view === key ? "active" : ""}`}
              onClick={() => nav(key)}
              style={
                key === "admin"
                  ? {
                      color: "var(--accent)",
                      textShadow: "0 0 12px rgba(0,255,0,0.3)",
                    }
                  : undefined
              }
            >
              {label}
            </button>
          ))}
        </nav>

        {user ? (
          <div className="nav-user-area">
            <button
              className={`nav-user-link ${view === "profile" ? "active" : ""}`}
              onClick={() => nav("profile")}
            >
              <User size={13} />
              {user.username.toUpperCase()}
            </button>
            <button className="btn btn-outline btn-sm nav-cta" onClick={logout}>
              <LogOut size={13} /> LOG OUT
            </button>
          </div>
        ) : (
          <button className="btn btn-primary btn-sm nav-cta" onClick={() => nav("community")}>
            <LogIn size={13} /> JOIN
          </button>
        )}

        <button className="burger" aria-label="Menu" onClick={() => setIsMenuOpen((open) => !open)}>
          {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {isMenuOpen && (
        <div className="mobile-menu">
          {allLinks.map(([key, label]) => (
            <button
              key={key}
              className={`nav-link ${view === key ? "active" : ""}`}
              onClick={() => handleNav(key)}
              style={
                key === "admin"
                  ? {
                      color: "var(--accent)",
                      textShadow: "0 0 12px rgba(0,255,0,0.3)",
                    }
                  : undefined
              }
            >
              {label}
            </button>
          ))}
          {user ? (
            <>
              <button
                className={`nav-user-link ${view === "profile" ? "active" : ""}`}
                onClick={() => handleNav("profile")}
              >
                PROFILE
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => { logout(); setIsMenuOpen(false); }}>
                LOG OUT
              </button>
            </>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => handleNav("community")}>
              JOIN
            </button>
          )}
        </div>
      )}
    </header>
  );
}
