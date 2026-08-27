import { useState, useEffect, useCallback } from "react";
import {
  Shield,
  ShieldOff,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { adminBansApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

const DURATION_LABELS = {
  "1d": "1 DAY",
  "7d": "7 DAYS",
  "30d": "30 DAYS",
  permanent: "PERMANENT",
};

export default function BansPanel() {
  const [bans, setBans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchBans = useCallback(() => {
    setLoading(true);
    setError(null);
    adminBansApi
      .list("")
      .then((res) => setBans(res.bans || res.data || []))
      .catch((err) => setError(err?.error || "Failed to load bans"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchBans();
  }, [fetchBans]);

  async function handleDeactivate(id) {
    if (!confirm("Deactivate this ban?")) return;
    setActionLoading(true);
    try {
      await adminBansApi.remove(id);
      fetchBans();
    } catch (err) {
      alert(err?.error || "Failed to deactivate ban");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          BANS
        </h1>
        <p className="eyebrow">ACTIVE ENFORCEMENT ACTIONS</p>
      </div>

      {loading ? (
        <Spinner text="LOADING BANS..." />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : bans.length === 0 ? (
        <div className="empty-state">
          <ShieldCheck size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
          <div>NO ACTIVE BANS</div>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontFamily: "var(--mono)",
              fontSize: 12,
            }}
          >
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["TARGET", "TYPE", "REASON", "DURATION", "ISSUED BY", "STATUS", "ACTIONS"].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "12px 14px",
                        color: "var(--text-dim)",
                        letterSpacing: "0.1em",
                        fontWeight: 500,
                        fontSize: 10,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {bans.map((b) => {
                const isActive =
                  b.status === "active" || (!b.status && !b.is_deactivated);
                return (
                  <tr
                    key={b.id}
                    style={{
                      borderBottom: "1px solid var(--border)",
                      transition: "background 0.12s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "var(--accent-dim)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "transparent")
                    }
                  >
                    <td style={{ padding: "12px 14px", color: "var(--text)", fontWeight: 600 }}>
                      {b.target_name || b.target || "—"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span className="tag">
                        {(b.target_type || "USER").toUpperCase()}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "12px 14px",
                        color: "var(--text-dim)",
                        maxWidth: 200,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {b.reason || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                      {DURATION_LABELS[b.duration] || b.duration?.toUpperCase() || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                      {b.issued_by_name || b.issued_by || "—"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span
                        style={{
                          fontFamily: "var(--mono)",
                          fontSize: 10,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: isActive ? "var(--red)" : "var(--text-dim)",
                        }}
                      >
                        {isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      {isActive && (
                        <button
                          className="btn btn-outline btn-sm"
                          style={{
                            padding: "5px 10px",
                            fontSize: 10,
                            color: "var(--accent)",
                          }}
                          onClick={() => handleDeactivate(b.id)}
                          disabled={actionLoading}
                          title="Deactivate ban"
                        >
                          <ShieldOff size={13} /> DEACTIVATE
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
