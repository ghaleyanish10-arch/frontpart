import { useState, useEffect } from "react";
import { Search, Lock, Unlock } from "lucide-react";
import { useAdminApi } from "../../hooks/useAdmin";
import { formatDate } from "../../utils/constants";

export default function TeamModeration() {
  const { data, loading, fetchAdmin } = useAdminApi();
  const [search, setSearch] = useState("");
  const [frozenFilter, setFrozenFilter] = useState("");
  const [freezeModal, setFreezeModal] = useState(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const params = new URLSearchParams({ search, frozen: frozenFilter });
    fetchAdmin(`teams?${params}`).catch(() => {});
  }, [search, frozenFilter]);

  async function handleFreeze(teamId) {
    await fetchAdmin(`teams/${teamId}/freeze`, { method: "POST", body: JSON.stringify({ reason }) });
    setFreezeModal(null);
    setReason("");
    fetchAdmin(`teams?search=${search}&frozen=${frozenFilter}`).catch(() => {});
  }

  async function handleUnfreeze(teamId) {
    await fetchAdmin(`teams/${teamId}/unfreeze`, { method: "POST" });
    fetchAdmin(`teams?search=${search}&frozen=${frozenFilter}`).catch(() => {});
  }

  const teams = data?.data || [];

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Team Moderation</h1>
          <p className="panel-subtitle">Manage teams, freeze violations, verify rosters</p>
        </div>
      </div>

      <div className="toolbar">
        <div style={{ display: "flex", gap: 8 }}>
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search teams..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className={`chip ${frozenFilter === "1" ? "chip-active" : ""}`} onClick={() => setFrozenFilter(frozenFilter === "1" ? "" : "1")}>
            Frozen Only
          </button>
        </div>
      </div>

      <div className="hud-card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Team</th>
              <th>Captain</th>
              <th>Members</th>
              <th>Region</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="nav-avatar" style={{ width: 28, height: 28, fontSize: 10 }}>{t.tag}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-4)" }}>Tag: {t.tag}</div>
                    </div>
                  </div>
                </td>
                <td className="cell-mono">{t.captain_name}</td>
                <td className="cell-mono">{t.member_count}</td>
                <td className="cell-mono">{t.region || "—"}</td>
                <td>
                  {t.is_frozen ? (
                    <span className="status-badge frozen">Frozen</span>
                  ) : (
                    <span className="status-badge completed">Active</span>
                  )}
                </td>
                <td className="cell-actions">
                  {!t.is_frozen ? (
                    <button className="btn btn-ghost btn-sm" onClick={() => setFreezeModal(t)} title="Freeze Team" style={{ color: "var(--orange)" }}><Lock size={14} /></button>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleUnfreeze(t.id)} title="Unfreeze Team" style={{ color: "var(--green)" }}><Unlock size={14} /></button>
                  )}
                </td>
              </tr>
            ))}
            {teams.length === 0 && <tr><td colSpan={6} className="empty-state">No teams found</td></tr>}
          </tbody>
        </table>
      </div>

      {freezeModal && (
        <div className="modal-overlay" onClick={() => setFreezeModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2 className="modal-title">Freeze "{freezeModal.name}"</h2>
              <button className="modal-close" onClick={() => setFreezeModal(null)}>X</button>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 16 }}>
              Freezing a team prevents them from registering for new tournaments.
            </p>
            <label className="field"><span>Reason</span>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} style={{ resize: "vertical" }} placeholder="Describe the violation..." />
            </label>
            <div className="btn-row">
              <button className="btn btn-danger" onClick={() => handleFreeze(freezeModal.id)} disabled={!reason.trim()}>Freeze Team</button>
              <button className="btn btn-outline" onClick={() => setFreezeModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
