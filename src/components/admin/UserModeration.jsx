import { useState, useEffect } from "react";
import { Search, Shield, ShieldOff, Ban, BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { useAdminApi } from "../../hooks/useAdmin";
import { USER_ROLES, BAN_TYPES, formatDate } from "../../utils/constants";

export default function UserModeration() {
  const { data, loading, fetchAdmin } = useAdminApi();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [banModal, setBanModal] = useState(null);
  const [banForm, setBanForm] = useState({ ban_type: "temporary", reason: "", expires_at: "" });

  useEffect(() => {
    const params = new URLSearchParams({ page, search, role: roleFilter });
    fetchAdmin(`users?${params}`).catch(() => {});
  }, [page, search, roleFilter]);

  async function handleSetRole(userId, newRole) {
    await fetchAdmin(`users/${userId}/role`, { method: "PUT", body: JSON.stringify({ role: newRole }) });
    fetchAdmin(`users?page=${page}&search=${search}&role=${roleFilter}`).catch(() => {});
  }

  async function handleBan(userId) {
    await fetchAdmin(`users/${userId}/ban`, { method: "POST", body: JSON.stringify(banForm) });
    setBanModal(null);
    fetchAdmin(`users?page=${page}&search=${search}&role=${roleFilter}`).catch(() => {});
  }

  async function handleUnban(userId) {
    await fetchAdmin(`users/${userId}/unban`, { method: "POST" });
    fetchAdmin(`users?page=${page}&search=${search}&role=${roleFilter}`).catch(() => {});
  }

  async function handleVerify(userId) {
    await fetchAdmin(`users/${userId}/verify`, { method: "POST" });
    fetchAdmin(`users?page=${page}&search=${search}&role=${roleFilter}`).catch(() => {});
  }

  const users = data?.data || [];
  const totalPages = data?.pages || 1;

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">User Moderation</h1>
          <p className="panel-subtitle">Manage user accounts, roles, and bans</p>
        </div>
      </div>

      <div className="toolbar">
        <div style={{ display: "flex", gap: 8 }}>
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search users..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="chip" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} style={{ background: "var(--surface)", cursor: "pointer" }}>
            <option value="">All Roles</option>
            {USER_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <span className="eyebrow">{data?.total || 0} users</span>
      </div>

      <div className="hud-card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Region</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="nav-avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{u.username?.[0]?.toUpperCase()}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{u.username}</div>
                      <div style={{ fontSize: 11, color: "var(--text-4)" }}>{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <select className="chip" value={u.role} onChange={(e) => handleSetRole(u.id, e.target.value)} style={{ background: "var(--surface)", cursor: "pointer", fontSize: 10 }}>
                    {USER_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </td>
                <td className="cell-mono">{u.region || "—"}</td>
                <td>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {u.is_banned && <span className="status-badge banned">Banned ({u.ban_type})</span>}
                    {u.is_verified && <span className="status-badge verified">Verified</span>}
                    {!u.is_banned && !u.is_verified && <span className="status-badge draft">Normal</span>}
                  </div>
                </td>
                <td className="cell-mono" style={{ fontSize: 11 }}>{formatDate(u.created_at)}</td>
                <td className="cell-actions">
                  {!u.is_verified && (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleVerify(u.id)} title="Verify"><BadgeCheck size={14} /></button>
                  )}
                  {!u.is_banned ? (
                    <button className="btn btn-ghost btn-sm" onClick={() => setBanModal(u)} title="Ban" style={{ color: "var(--red)" }}><Ban size={14} /></button>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleUnban(u.id)} title="Unban" style={{ color: "var(--green)" }}><ShieldOff size={14} /></button>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={6} className="empty-state">No users found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16 }}>
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={14} /></button>
          <span className="eyebrow" style={{ lineHeight: "32px" }}>Page {page} of {totalPages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight size={14} /></button>
        </div>
      )}

      {banModal && (
        <div className="modal-overlay" onClick={() => setBanModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2 className="modal-title">Ban {banModal.username}</h2>
              <button className="modal-close" onClick={() => setBanModal(null)}>X</button>
            </div>
            <label className="field"><span>Ban Type</span>
              <select value={banForm.ban_type} onChange={(e) => setBanForm({ ...banForm, ban_type: e.target.value })}>
                {BAN_TYPES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </select>
            </label>
            <label className="field"><span>Reason</span><textarea value={banForm.reason} onChange={(e) => setBanForm({ ...banForm, reason: e.target.value })} rows={3} style={{ resize: "vertical" }} /></label>
            {banForm.ban_type === "temporary" && (
              <label className="field"><span>Expires At</span><input type="date" value={banForm.expires_at} onChange={(e) => setBanForm({ ...banForm, expires_at: e.target.value })} /></label>
            )}
            <div className="btn-row">
              <button className="btn btn-danger" onClick={() => handleBan(banModal.id)}>Confirm Ban</button>
              <button className="btn btn-outline" onClick={() => setBanModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
