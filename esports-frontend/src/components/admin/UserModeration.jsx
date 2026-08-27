import { useState, useEffect, useCallback } from "react";
import { Search, ShieldAlert, ShieldCheck, Ban, UserCog, X, Users } from "lucide-react";
import { adminUsersApi, adminBansApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

const ROLE_FILTERS = ["ALL", "PLAYER", "CAPTAIN", "ADMIN"];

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

function RoleBadge({ role }) {
  const colors = {
    admin: { bg: "rgba(0,255,0,0.15)", color: "var(--accent)", border: "rgba(0,255,0,0.3)" },
    captain: { bg: "rgba(0,150,255,0.12)", color: "#0096FF", border: "rgba(0,150,255,0.25)" },
    player: { bg: "var(--surface-2)", color: "var(--text-dim)", border: "var(--border)" },
  };
  const s = colors[role] || colors.player;
  return (
    <span
      style={{
        fontFamily: "var(--mono)",
        fontSize: 10,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        padding: "3px 8px",
        borderRadius: "var(--radius-sm)",
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {role?.toUpperCase() || "PLAYER"}
    </span>
  );
}

export default function UserModeration() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [banModal, setBanModal] = useState(null);
  const [banReason, setBanReason] = useState("");
  const [banDuration, setBanDuration] = useState("permanent");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchUsers = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (roleFilter !== "ALL") params.set("role", roleFilter.toLowerCase());
    adminUsersApi
      .list(params.toString())
      .then((res) => setUsers(res.users || res.data || []))
      .catch((err) => setError(err?.error || "Failed to load users"))
      .finally(() => setLoading(false));
  }, [debouncedSearch, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function handleChangeRole(userId, newRole) {
    setActionLoading(true);
    try {
      await adminUsersApi.update({ id: userId, role: newRole });
      fetchUsers();
    } catch (err) {
      alert(err?.error || "Failed to update role");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleBan() {
    if (!banModal) return;
    setActionLoading(true);
    try {
      await adminBansApi.create({
        target_type: "user",
        target_id: banModal.id,
        reason: banReason,
        duration: banDuration,
      });
      setBanModal(null);
      setBanReason("");
      setBanDuration("permanent");
      fetchUsers();
    } catch (err) {
      alert(err?.error || "Failed to ban user");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnban(userId) {
    setActionLoading(true);
    try {
      await adminUsersApi.update({ id: userId, status: "active" });
      fetchUsers();
    } catch (err) {
      alert(err?.error || "Failed to unban user");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          USER MODERATION
        </h1>
        <p className="eyebrow">MANAGE USER ACCOUNTS</p>
      </div>

      <div className="toolbar">
        <div className="search-box" style={{ minWidth: 280 }}>
          <Search size={15} style={{ color: "var(--text-dim)", flexShrink: 0 }} />
          <input
            placeholder="Search by username or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-row">
          {ROLE_FILTERS.map((r) => (
            <button
              key={r}
              className={`chip ${roleFilter === r ? "chip-active" : ""}`}
              onClick={() => setRoleFilter(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner text="LOADING USERS..." />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : users.length === 0 ? (
        <div className="empty-state">
          <Users size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
          <div>NO USERS FOUND</div>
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
                {["USERNAME", "EMAIL", "ROLE", "STATUS", "JOINED", "LAST LOGIN", "ACTIONS"].map(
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
              {users.map((u) => (
                <tr
                  key={u.id}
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
                    {u.username}
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                    {u.email}
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <RoleBadge role={u.role} />
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <span
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: 10,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        color:
                          u.status === "banned" || u.is_banned
                            ? "var(--red)"
                            : "var(--accent)",
                      }}
                    >
                      {u.status === "banned" || u.is_banned ? "BANNED" : "ACTIVE"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)", whiteSpace: "nowrap" }}>
                    {u.created_at
                      ? new Date(u.created_at).toLocaleDateString()
                      : "—"}
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)", whiteSpace: "nowrap" }}>
                    {u.last_login
                      ? new Date(u.last_login).toLocaleDateString()
                      : "—"}
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <select
                        style={{
                          ...selectStyle,
                          width: "auto",
                          padding: "5px 28px 5px 8px",
                          fontSize: 10,
                        }}
                        value={u.role || "player"}
                        onChange={(e) => handleChangeRole(u.id, e.target.value)}
                        disabled={actionLoading}
                      >
                        <option value="player">PLAYER</option>
                        <option value="captain">CAPTAIN</option>
                        <option value="admin">ADMIN</option>
                      </select>
                      {u.status === "banned" || u.is_banned ? (
                        <button
                          className="btn btn-outline btn-sm"
                          style={{ padding: "5px 8px", fontSize: 10 }}
                          onClick={() => handleUnban(u.id)}
                          disabled={actionLoading}
                          title="Unban"
                        >
                          <ShieldCheck size={13} />
                        </button>
                      ) : (
                        <button
                          className="btn btn-outline btn-sm"
                          style={{
                            padding: "5px 8px",
                            fontSize: 10,
                            color: "var(--red)",
                            borderColor: "rgba(255,51,51,0.3)",
                          }}
                          onClick={() => setBanModal(u)}
                          disabled={actionLoading}
                          title="Ban user"
                        >
                          <Ban size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {banModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
          onClick={() => setBanModal(null)}
        >
          <div
            className="hud-card"
            style={{ width: 420, maxWidth: "90vw", padding: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 className="h2" style={{ fontSize: 16, margin: 0 }}>
                BAN USER: {banModal.username}
              </h3>
              <button
                className="btn btn-outline btn-sm"
                style={{ padding: "4px 8px" }}
                onClick={() => setBanModal(null)}
              >
                <X size={14} />
              </button>
            </div>
            <label className="field">
              REASON
              <textarea
                style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Reason for ban..."
              />
            </label>
            <label className="field">
              DURATION
              <select
                style={selectStyle}
                value={banDuration}
                onChange={(e) => setBanDuration(e.target.value)}
              >
                <option value="1d">1 DAY</option>
                <option value="7d">7 DAYS</option>
                <option value="30d">30 DAYS</option>
                <option value="permanent">PERMANENT</option>
              </select>
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16, gap: 8 }}>
              <button className="btn btn-outline btn-sm" onClick={() => setBanModal(null)}>
                CANCEL
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleBan}
                disabled={actionLoading || !banReason}
                style={{ background: "var(--red)", color: "#fff" }}
              >
                {actionLoading ? "BANNING..." : "CONFIRM BAN"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
