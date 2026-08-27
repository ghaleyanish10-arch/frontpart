import { useState } from "react";
import { Menu, X, Shield, User, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const NAV_LINKS = [
  ["home", "HOME"],
  ["tournaments", "TOURNAMENTS"],
  ["live", "LIVE"],
  ["community", "COMMUNITY"],
];

export default function NavBar({ view, nav }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, logout, hasRole } = useAuth();

  function handleNav(target) {
    nav(target);
    setIsMenuOpen(false);
    setShowUserMenu(false);
  }

  const isAdmin = hasRole("admin", "super_admin");

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button className="brand" onClick={() => handleNav("home")}>
          <span className="brand-mark" /> APEX ARENA
        </button>

        <nav className="nav-links">
          {NAV_LINKS.map(([key, label]) => (
            <button key={key} className={`nav-link ${view === key ? "active" : ""}`} onClick={() => handleNav(key)}>
              {label}
            </button>
          ))}
          {isAdmin && (
            <button className={`nav-link ${view === "admin" ? "active" : ""}`} onClick={() => handleNav("admin")}>
              <Shield size={12} style={{ marginRight: 4 }} /> ADMIN
            </button>
          )}
        </nav>

        <div className="nav-right">
          {user ? (
            <div style={{ position: "relative" }}>
              <button className="nav-avatar" onClick={() => setShowUserMenu(!showUserMenu)}>
                {user.username?.[0]?.toUpperCase()}
              </button>
              {showUserMenu && (
                <div style={{
                  position: "absolute", right: 0, top: "100%", marginTop: 8, width: 200,
                  background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)",
                  padding: "8px 0", zIndex: 50, boxShadow: "0 8px 32px rgba(0,0,0,.5)",
                }}>
                  <div style={{ padding: "8px 16px", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{user.username}</div>
                    <div style={{ fontSize: 11, color: "var(--text-4)" }}>{user.email}</div>
                  </div>
                  <button className="admin-nav-item" style={{ width: "100%", borderRadius: 0 }} onClick={() => handleNav("profile")}>
                    <User size={14} /> Profile
                  </button>
                  <button className="admin-nav-item" style={{ width: "100%", borderRadius: 0, color: "var(--red)" }} onClick={() => { logout(); handleNav("home"); }}>
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button className="btn btn-outline btn-sm" onClick={() => handleNav("login")}>
                SIGN IN
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => handleNav("community")}>
                JOIN
              </button>
            </>
          )}
        </div>

        <button className="burger" aria-label="Menu" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {isMenuOpen && (
        <div className="mobile-menu">
          {NAV_LINKS.map(([key, label]) => (
            <button key={key} className={`nav-link ${view === key ? "active" : ""}`} onClick={() => handleNav(key)}>
              {label}
            </button>
          ))}
          {isAdmin && <button className="nav-link" onClick={() => handleNav("admin")}>ADMIN</button>}
          {user ? (
            <>
              <button className="nav-link" onClick={() => handleNav("profile")}>PROFILE</button>
              <button className="btn btn-outline btn-sm" onClick={() => { logout(); handleNav("home"); }}>SIGN OUT</button>
            </>
          ) : (
            <>
              <button className="nav-link" onClick={() => handleNav("login")}>SIGN IN</button>
              <button className="btn btn-primary btn-sm" onClick={() => handleNav("community")}>JOIN</button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
