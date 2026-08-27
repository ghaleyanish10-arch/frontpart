import { useState, useEffect } from "react";
import { MessageSquare, Gavel, Clock, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { useAdminApi } from "../../hooks/useAdmin";
import { DISPUTE_ACTIONS, formatDate } from "../../utils/constants";

export default function DisputeDesk() {
  const { data, loading, fetchAdmin } = useAdminApi();
  const [statusFilter, setStatusFilter] = useState("");
  const [detail, setDetail] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [resolveAction, setResolveAction] = useState("no_action");
  const [resolveNote, setResolveNote] = useState("");

  useEffect(() => {
    const params = new URLSearchParams({ status: statusFilter });
    fetchAdmin(`disputes?${params}`).catch(() => {});
  }, [statusFilter]);

  async function handleAssign(id) {
    await fetchAdmin(`disputes/${id}/assign`, { method: "PUT" });
    fetchAdmin(`disputes?status=${statusFilter}`).catch(() => {});
  }

  async function handleResolve(id) {
    await fetchAdmin(`disputes/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ action_taken: resolveAction, resolution: resolveNote, match_id: detail?.match_id }),
    });
    setDetail(null);
    fetchAdmin(`disputes?status=${statusFilter}`).catch(() => {});
  }

  const disputes = data?.data || [];
  const statusCounts = { open: 0, under_review: 0, resolved: 0 };
  disputes.forEach((d) => { if (statusCounts[d.status] !== undefined) statusCounts[d.status]++; });

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Dispute Resolution Desk</h1>
          <p className="panel-subtitle">Review and resolve match disputes</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="filter-row">
          {[
            { key: "", label: "ALL", count: disputes.length },
            { key: "open", label: "OPEN", count: statusCounts.open, color: "var(--cyan)" },
            { key: "under_review", label: "REVIEWING", count: statusCounts.under_review, color: "var(--orange)" },
            { key: "resolved", label: "RESOLVED", count: statusCounts.resolved, color: "var(--green)" },
          ].map((s) => (
            <button key={s.key} className={`chip ${statusFilter === s.key ? "chip-active" : ""}`} onClick={() => setStatusFilter(s.key)}>
              {s.label} ({s.count})
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        {disputes.map((d) => (
          <div key={d.id} className="hud-card" style={{ padding: "16px 20px", cursor: "pointer" }} onClick={() => setDetail(d)}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
                <AlertTriangle size={16} style={{ color: d.status === "open" ? "var(--cyan)" : d.status === "under_review" ? "var(--orange)" : "var(--green)", flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{d.team1_name} vs {d.team2_name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.reason}</div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                <span className={`status-badge ${d.status}`}>{d.status?.replace(/_/g, " ")}</span>
                <span className="cell-mono" style={{ fontSize: 11, color: "var(--text-4)" }}>{formatDate(d.created_at)}</span>
                {d.status === "open" && (
                  <button className="btn btn-cyan btn-sm" onClick={(e) => { e.stopPropagation(); handleAssign(d.id); }}>Claim</button>
                )}
              </div>
            </div>
          </div>
        ))}
        {disputes.length === 0 && <div className="empty-state">No disputes found</div>}
      </div>

      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h2 className="modal-title">Dispute: {detail.team1_name} vs {detail.team2_name}</h2>
              <button className="modal-close" onClick={() => setDetail(null)}>X</button>
            </div>

            <div className="grid grid-2" style={{ marginBottom: 20 }}>
              <div>
                <div className="eyebrow" style={{ marginBottom: 6 }}>Raised By</div>
                <div style={{ fontSize: 13 }}>{detail.raised_by_name}</div>
              </div>
              <div>
                <div className="eyebrow" style={{ marginBottom: 6 }}>Assigned Admin</div>
                <div style={{ fontSize: 13 }}>{detail.assigned_admin_name || "Unassigned"}</div>
              </div>
              <div>
                <div className="eyebrow" style={{ marginBottom: 6 }}>Lobby ID</div>
                <div className="cell-mono" style={{ fontSize: 13 }}>{detail.lobby_id || "N/A"}</div>
              </div>
              <div>
                <div className="eyebrow" style={{ marginBottom: 6 }}>Score</div>
                <div style={{ fontSize: 13 }}>{detail.team1_score} - {detail.team2_score}</div>
              </div>
            </div>

            <div className="hud-card" style={{ marginBottom: 20, padding: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 6 }}>Reason</div>
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>{detail.reason}</div>
            </div>

            {detail.status !== "resolved" && (
              <div>
                <div className="eyebrow" style={{ marginBottom: 12 }}>Resolution Actions</div>
                <div className="grid grid-4" style={{ marginBottom: 16 }}>
                  {DISPUTE_ACTIONS.map((a) => (
                    <button
                      key={a.value}
                      className={`btn ${resolveAction === a.value ? "" : "btn-outline"}`}
                      style={resolveAction === a.value ? { background: a.color, color: "#0a0a0a", borderColor: a.color } : {}}
                      onClick={() => setResolveAction(a.value)}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
                <label className="field"><span>Resolution Notes</span>
                  <textarea value={resolveNote} onChange={(e) => setResolveNote(e.target.value)} rows={3} style={{ resize: "vertical" }} placeholder="Document your decision..." />
                </label>
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={() => handleResolve(detail.id)}>Resolve Dispute</button>
                  <button className="btn btn-outline" onClick={() => setDetail(null)}>Cancel</button>
                </div>
              </div>
            )}

            {detail.status === "resolved" && (
              <div className="hud-card" style={{ padding: 16, background: "rgba(0,230,118,.05)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <CheckCircle size={14} style={{ color: "var(--green)" }} />
                  <span className="eyebrow" style={{ color: "var(--green)" }}>Resolved</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--text-3)" }}>{detail.resolution || "No notes provided."}</div>
                <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 4 }}>Action: {detail.action_taken?.replace(/_/g, " ")}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
