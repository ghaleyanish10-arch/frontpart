import { useState } from "react";
import {
  LayoutDashboard, Trophy, Users, ShieldAlert, Gamepad2, BarChart3,
  ScrollText, Settings, LogOut, ChevronRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import MetricsPanel from "./MetricsPanel";
import TournamentEngine from "./TournamentEngine";
import UserModeration from "./UserModeration";
import TeamModeration from "./TeamModeration";
import DisputeDesk from "./DisputeDesk";
import GameConfig from "./GameConfig";
import AuditLog from "./AuditLog";

const SIDEBAR_ITEMS = [
  { key: "metrics", label: "Dashboard", icon: BarChart3 },
  { key: "tournaments", label: "Tournament Engine", icon: Trophy },
  { key: "users", label: "User Moderation", icon: Users },
  { key: "teams", label: "Team Moderation", icon: ShieldAlert },
  { key: "disputes", label: "Dispute Desk", icon: ScrollText },
  { key: "games", label: "Game Config", icon: Gamepad2 },
  { key: "audit", label: "Audit Log", icon: Settings },
];

export default function AdminDashboard() {
  const [panel, setPanel] = useState("metrics");
  const { user, logout } = useAuth();

  function renderPanel() {
    switch (panel) {
      case "metrics": return <MetricsPanel />;
      case "tournaments": return <TournamentEngine />;
      case "users": return <UserModeration />;
      case "teams": return <TeamModeration />;
      case "disputes": return <DisputeDesk />;
      case "games": return <GameConfig />;
      case "audit": return <AuditLog />;
      default: return <MetricsPanel />;
    }
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-title">Control Panel</div>
        <nav className="admin-nav">
          {SIDEBAR_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`admin-nav-item ${panel === key ? "active" : ""}`}
              onClick={() => setPanel(key)}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </nav>
        <div style={{ padding: "0 8px", borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 24 }}>
          <div style={{ padding: "0 12px 8px", fontSize: 12, color: "var(--text-4)" }}>
            Signed in as <span style={{ color: "var(--accent)" }}>{user?.username}</span>
          </div>
          <button className="admin-nav-item" onClick={logout}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>
      <main className="admin-content">
        {renderPanel()}
      </main>
    </div>
  );
}
