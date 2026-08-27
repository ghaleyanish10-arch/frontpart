import { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { adminDisputesApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

const STATUS_FILTERS = ["ALL", "OPEN", "UNDER REVIEW", "RESOLVED", "DISMISSED"];

const REASON_COLORS = {
  cheating: { bg: "rgba(255,51,51,0.12)", color: "var(--red)", border: "rgba(255,51,51,0.25)" },
  unfair_play: { bg: "rgba(255,165,0,0.12)", color: "orange", border: "rgba(255,165,0,0.25)" },
  technical: { bg: "rgba(0,150,255,0.12)", color: "#0096FF", border: "rgba(0,150,255,0.25)" },
  no_show: { bg: "rgba(255,255,0,0.1)", color: "#CCCC00", border: "rgba(255,255,0,0.2)" },
  other: { bg: "var(--surface-2)", color: "var(--text-dim)", border: "var(--border)" },
};

const STATUS_STYLES = {
  open: { color: "var(--accent)", label: "OPEN" },
  "under review": { color: "#0096FF", label: "UNDER REVIEW" },
  "under_review": { color: "#0096FF", label: "UNDER REVIEW" },
  resolved: { color: "var(--text-dim)", label: "RESOLVED" },
  dismissed: { color: "var(--text-dim)", label: "DISMISSED" },
};

const inputStyle = {
  background: "var(--surface-2)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)",
  padding: "10px 12px",
  color: "var(--text)",
  fontSize: 13,
  fontFamily: "var(--display)",
  outline: "none",
  width: "100%",
  transition: "border-color 0.12s",
};

const selectStyle = {
  ...inputStyle,
  appearance: "none",
  paddingRight: 30,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237a8070' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 10px center",
};

export default function DisputeDesk() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState(null);
  const [resolution, setResolution] = useState("");
  const [resolutionStatus, setResolutionStatus] = useState("resolved");
  const [forceWinner, setForceWinner] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchDisputes = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter.toLowerCase().replace(" ", "_"));
    adminDisputesApi
      .list(params.toString())
      .then((res) => setDisputes(res.disputes || res.data || []))
      .catch((err) => setError(err?.error || "Failed to load disputes"))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    fetchDisputes();
  }, [fetchDisputes]);

  function toggleExpand(id) {
    setExpandedId(expandedId === id ? null : id);
    setResolution("");
    setResolutionStatus("resolved");
    setForceWinner("");
  }

  async function handleResolve(dispute) {
    setSaving(true);
    try {
      await adminDisputesApi.resolve({
        id: dispute.id,
        status: resolutionStatus,
        resolution,
        force_winner: forceWinner || undefined,
      });
      setExpandedId(null);
      fetchDisputes();
    } catch (err) {
      alert(err?.error || "Failed to resolve dispute");
    } finally {
      setSaving(false);
    }
  }

  function getReasonStyle(reason) {
    const key = reason?.toLowerCase().replace(/\s+/g, "_") || "other";
    return REASON_COLORS[key] || REASON_COLORS.other;
  }

  function getStatusStyle(status) {
    const key = status?.toLowerCase() || "open";
    return STATUS_STYLES[key] || STATUS_STYLES.open;
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          DISPUTE DESK
        </h1>
        <p className="eyebrow">REVIEW AND RESOLVE DISPUTES</p>
      </div>

      <div className="toolbar">
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <div className="filter-row">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                className={`chip ${statusFilter === s ? "chip-active" : ""}`}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <span className="eyebrow">
          {disputes.length} DISPUTE{disputes.length !== 1 ? "S" : ""}
        </span>
      </div>

      {loading ? (
        <Spinner text="LOADING DISPUTES..." />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : disputes.length === 0 ? (
        <div className="empty-state">
          <AlertTriangle size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
          <div>NO DISPUTES FOUND</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {disputes.map((d) => {
            const expanded = expandedId === d.id;
            const rs = getReasonStyle(d.reason);
            const ss = getStatusStyle(d.status);
            return (
              <div
                key={d.id}
                className="hud-card"
                style={{
                  padding: 0,
                  overflow: "hidden",
                }}
              >
                <button
                  onClick={() => toggleExpand(d.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    width: "100%",
                    background: "transparent",
                    border: "none",
                    padding: "16px 20px",
                    cursor: "pointer",
                    textAlign: "left",
                    fontFamily: "var(--mono)",
                    fontSize: 12,
                  }}
                >
                  <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                    <span style={{ color: "var(--text-dim)", minWidth: 70 }}>
                      #{d.id}
                    </span>
                    <span style={{ color: "var(--text)", fontWeight: 600 }}>
                      {d.reporter || d.reporter_name || "Unknown"}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: 10,
                        letterSpacing: "0.06em",
                        padding: "2px 8px",
                        borderRadius: "var(--radius-sm)",
                        background: rs.bg,
                        color: rs.color,
                        border: `1px solid ${rs.border}`,
                        textTransform: "uppercase",
                      }}
                    >
                      {d.reason?.replace(/_/g, " ") || "OTHER"}
                    </span>
                    <span style={{ color: ss.color, fontSize: 11, letterSpacing: "0.08em" }}>
                      {ss.label}
                    </span>
                    <span style={{ color: "var(--text-dim)", fontSize: 11 }}>
                      Match #{d.match_id || "—"}
                    </span>
                  </div>
                  <span style={{ color: "var(--text-dim)", fontSize: 11, whiteSpace: "nowrap" }}>
                    {d.created_at ? new Date(d.created_at).toLocaleDateString() : ""}
                  </span>
                  {expanded ? (
                    <ChevronUp size={16} style={{ color: "var(--text-dim)" }} />
                  ) : (
                    <ChevronDown size={16} style={{ color: "var(--text-dim)" }} />
                  )}
                </button>

                {expanded && (
                  <div
                    style={{
                      borderTop: "1px solid var(--border)",
                      padding: "20px",
                      background: "var(--surface-2)",
                    }}
                  >
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }} className="dispute-detail-grid">
                      <div>
                        <div className="eyebrow" style={{ marginBottom: 6 }}>DESCRIPTION</div>
                        <p style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.6, margin: 0 }}>
                          {d.description || "No description provided."}
                        </p>
                      </div>
                      <div>
                        <div className="eyebrow" style={{ marginBottom: 6 }}>DETAILS</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, fontFamily: "var(--mono)" }}>
                          <span style={{ color: "var(--text-dim)" }}>
                            REPORTER: <span style={{ color: "var(--text)" }}>{d.reporter || d.reporter_name || "—"}</span>
                          </span>
                          <span style={{ color: "var(--text-dim)" }}>
                            TEAM: <span style={{ color: "var(--text)" }}>{d.team_name || d.team || "—"}</span>
                          </span>
                          <span style={{ color: "var(--text-dim)" }}>
                            MATCH: <span style={{ color: "var(--text)" }}>#{d.match_id || "—"}</span>
                          </span>
                          <span style={{ color: "var(--text-dim)" }}>
                            EVIDENCE: <span style={{ color: "var(--text)" }}>{d.evidence || "None"}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {d.status !== "resolved" && d.status !== "dismissed" && (
                      <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                        <div className="eyebrow" style={{ marginBottom: 12 }}>RESOLUTION</div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }} className="dispute-form-grid">
                          <label className="field">
                            STATUS
                            <select
                              style={selectStyle}
                              value={resolutionStatus}
                              onChange={(e) => setResolutionStatus(e.target.value)}
                            >
                              <option value="resolved">RESOLVED</option>
                              <option value="dismissed">DISMISSED</option>
                              <option value="rematch">REMATCH</option>
                            </select>
                          </label>
                          <label className="field">
                            FORCE WINNER (OPTIONAL)
                            <select
                              style={selectStyle}
                              value={forceWinner}
                              onChange={(e) => setForceWinner(e.target.value)}
                            >
                              <option value="">None</option>
                              {d.team_a_name && <option value={d.team_a}>{d.team_a_name}</option>}
                              {d.team_b_name && <option value={d.team_b}>{d.team_b_name}</option>}
                              {d.team1 && <option value={d.team1}>{d.team1}</option>}
                              {d.team2 && <option value={d.team2}>{d.team2}</option>}
                            </select>
                          </label>
                        </div>
                        <label className="field">
                          RESOLUTION NOTE
                          <textarea
                            style={{ ...inputStyle, minHeight: 60, resize: "vertical" }}
                            value={resolution}
                            onChange={(e) => setResolution(e.target.value)}
                            placeholder="Explain the resolution..."
                          />
                        </label>
                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleResolve(d)}
                            disabled={saving}
                          >
                            {saving ? "SAVING..." : "SUBMIT RESOLUTION"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @media (max-width: 700px) {
          .dispute-detail-grid { grid-template-columns: 1fr !important; }
          .dispute-form-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
