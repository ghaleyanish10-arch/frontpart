import { useState, useEffect } from "react";
import {
  Users,
  Trophy,
  Radio,
  AlertTriangle,
  UserPlus,
  DollarSign,
  Swords,
  UsersRound,
} from "lucide-react";
import { adminAnalyticsApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

const METRIC_DEFS = [
  { key: "total_users", label: "TOTAL USERS", icon: Users },
  { key: "total_teams", label: "TOTAL TEAMS", icon: UsersRound },
  { key: "active_tournaments", label: "ACTIVE TOURNAMENTS", icon: Trophy },
  { key: "live_matches", label: "LIVE MATCHES", icon: Radio },
  { key: "pending_disputes", label: "PENDING DISPUTES", icon: AlertTriangle },
  { key: "monthly_registrations", label: "MONTHLY REGISTRATIONS", icon: UserPlus },
  { key: "total_prize_pool", label: "TOTAL PRIZE POOL", icon: DollarSign },
  { key: "total_matches", label: "TOTAL MATCHES", icon: Swords },
];

function formatValue(key, value) {
  if (value === null || value === undefined) return "—";
  if (key === "total_prize_pool") return "$" + Number(value).toLocaleString();
  return Number(value).toLocaleString();
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    adminAnalyticsApi
      .get()
      .then((res) => setData(res))
      .catch((err) => setError(err?.error || "Failed to load analytics"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner text="LOADING ANALYTICS..." />;
  if (error) return <div className="error-state">{error}</div>;

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          DASHBOARD
        </h1>
        <p className="eyebrow">SYSTEM OVERVIEW</p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
        }}
        className="admin-metrics-grid"
      >
        {METRIC_DEFS.map(({ key, label, icon: Icon }) => (
          <div
            key={key}
            className="hud-card"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              padding: 24,
              position: "relative",
              overflow: "hidden",
              transition: "border-color 0.2s ease, box-shadow 0.2s ease",
              cursor: "default",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = "0 0 30px rgba(0,255,0,0.08)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = "none";
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: 2,
                background: "linear-gradient(90deg, var(--accent), transparent)",
                opacity: 0.3,
              }}
            />
            <div
              style={{
                width: 36,
                height: 36,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--accent-dim)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid rgba(0,255,0,0.15)",
              }}
            >
              <Icon size={18} style={{ color: "var(--accent)" }} />
            </div>
            <div
              style={{
                fontFamily: "var(--serif)",
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: "0.02em",
                color: "var(--text)",
              }}
            >
              {formatValue(key, data?.[key])}
            </div>
            <div className="eyebrow" style={{ marginTop: -4 }}>
              {label}
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @media (max-width: 1100px) {
          .admin-metrics-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 600px) {
          .admin-metrics-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
