import { useState } from "react";
import {
  LayoutDashboard,
  Trophy,
  Users,
  AlertTriangle,
  Gamepad2,
  Shield,
  Mail,
  Menu,
  X,
} from "lucide-react";

const SIDEBAR_ITEMS = [
  { key: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
  { key: "tournaments", label: "TOURNAMENTS", icon: Trophy },
  { key: "users", label: "USERS", icon: Users },
  { key: "disputes", label: "DISPUTES", icon: AlertTriangle },
  { key: "games", label: "GAMES", icon: Gamepad2 },
  { key: "bans", label: "BANS", icon: Shield },
  { key: "newsletters", label: "NEWSLETTERS", icon: Mail },
];

export default function AdminLayout({ activePanel, setPanel, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 60px)" }}>
      <button
        className="burger"
        aria-label="Toggle sidebar"
        onClick={() => setSidebarOpen((o) => !o)}
        style={{
          position: "fixed",
          top: 70,
          left: 12,
          zIndex: 51,
          display: "none",
          background: "#080a08",
          border: "1px solid var(--border)",
          color: "var(--text)",
          padding: "8px",
          borderRadius: "var(--radius-sm)",
        }}
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 49,
            display: "none",
          }}
          className="admin-overlay"
        />
      )}

      <aside
        className={`admin-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
        style={{
          width: 240,
          flexShrink: 0,
          background: "#080a08",
          borderRight: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          gap: 2,
          padding: "16px 0",
          position: "sticky",
          top: 60,
          height: "calc(100vh - 60px)",
          overflowY: "auto",
          zIndex: 50,
          transition: "transform 0.2s ease",
        }}
      >
        <div
          style={{
            fontFamily: "var(--mono)",
            fontSize: 10,
            letterSpacing: "0.14em",
            color: "var(--text-dim)",
            textTransform: "uppercase",
            padding: "8px 20px 12px",
            borderBottom: "1px solid var(--border)",
            marginBottom: 8,
          }}
        >
          ADMIN PANEL
        </div>
        {SIDEBAR_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = activePanel === key;
          return (
            <button
              key={key}
              onClick={() => {
                setPanel(key);
                setSidebarOpen(false);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: active ? "var(--accent-dim)" : "transparent",
                border: "none",
                borderLeft: active
                  ? "3px solid var(--accent)"
                  : "3px solid transparent",
                color: active ? "var(--accent)" : "var(--text-dim)",
                fontFamily: "var(--mono)",
                fontSize: 11,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                padding: "11px 20px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                width: "100%",
                textAlign: "left",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.color = "var(--text)";
                  e.currentTarget.style.background = "rgba(0,255,0,0.03)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.color = "var(--text-dim)";
                  e.currentTarget.style.background = "transparent";
                }
              }}
            >
              <Icon size={15} style={{ flexShrink: 0 }} />
              {label}
            </button>
          );
        })}
      </aside>

      <main
        className="admin-content"
        style={{
          flex: 1,
          padding: "32px",
          minWidth: 0,
          background: "var(--bg)",
        }}
      >
        {children}
      </main>

      <style>{`
        @media (max-width: 820px) {
          .admin-sidebar {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            height: 100vh !important;
            transform: translateX(-100%);
            z-index: 50 !important;
          }
          .admin-sidebar.sidebar-open {
            transform: translateX(0);
          }
          .admin-overlay {
            display: block !important;
          }
          .admin-content {
            padding: 32px 16px !important;
          }
        }
      `}</style>
    </div>
  );
}
