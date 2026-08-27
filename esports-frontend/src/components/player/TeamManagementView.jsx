import { useState, useEffect } from "react";
import { ArrowLeft, Plus, UserPlus, Trash2, Mail, Check, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import HudCard from "../common/HudCard.jsx";

export default function TeamManagementView({ nav }) {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", tag: "", region: "global", description: "" });
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [inviteUsername, setInviteUsername] = useState("");

  useEffect(() => {
    fetchTeams();
  }, []);

  async function fetchTeams() {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://192.168.1.103/esports-backend/api/teams", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setTeams(data.data || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreateTeam(e) {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://192.168.1.103/esports-backend/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowCreate(false);
        setForm({ name: "", tag: "", region: "global", description: "" });
        fetchTeams();
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleInvite(teamId) {
    if (!inviteUsername.trim()) return;
    try {
      const token = localStorage.getItem("token");
      await fetch(`http://192.168.1.103/esports-backend/api/teams/${teamId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username: inviteUsername }),
      });
      setInviteUsername("");
      fetchTeamDetail(teamId);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchTeamDetail(teamId) {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://192.168.1.103/esports-backend/api/teams/${teamId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setSelectedTeam(data.data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleRemoveMember(teamId, userId) {
    if (!confirm("Remove this member?")) return;
    try {
      const token = localStorage.getItem("token");
      await fetch(`http://192.168.1.103/esports-backend/api/teams/${teamId}/members/${userId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchTeamDetail(teamId);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>

      <div className="page-head">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 className="h2" style={{ fontSize: 32 }}>TEAM MANAGEMENT</h1>
            <p className="lede muted">Create, manage, and invite players to your team.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Create Team
          </button>
        </div>
      </div>

      {selectedTeam ? (
        <div>
          <button className="back-link" onClick={() => setSelectedTeam(null)}>
            <ArrowLeft size={14} /> BACK TO TEAMS
          </button>
          <HudCard style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
              <div className="nav-avatar" style={{ width: 48, height: 48, fontSize: 16 }}>{selectedTeam.tag}</div>
              <div>
                <h2 className="h2">{selectedTeam.name}</h2>
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <span className="tag">{selectedTeam.region}</span>
                  <span className="cell-mono" style={{ fontSize: 11, color: "var(--text-4)" }}>Captain: {selectedTeam.captain_name}</span>
                </div>
              </div>
            </div>
            {selectedTeam.description && <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 16 }}>{selectedTeam.description}</p>}
          </HudCard>

          <div className="grid grid-2">
            <HudCard>
              <h3 className="h3" style={{ marginBottom: 16 }}>Roster ({selectedTeam.members?.length || 0})</h3>
              {selectedTeam.members?.map((m) => (
                <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div className="nav-avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{m.username?.[0]?.toUpperCase()}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{m.display_name || m.username}</div>
                    <div style={{ fontSize: 11, color: "var(--text-4)" }}>{m.role}</div>
                  </div>
                  {m.role !== "captain" && <button className="btn btn-ghost btn-sm" onClick={() => handleRemoveMember(selectedTeam.id, m.user_id)} style={{ color: "var(--red)" }}><Trash2 size={14} /></button>}
                </div>
              ))}
            </HudCard>

            <HudCard>
              <h3 className="h3" style={{ marginBottom: 16 }}>Invite Player</h3>
              <div style={{ display: "flex", gap: 8 }}>
                <input className="search-box" style={{ flex: 1 }} placeholder="Username..." value={inviteUsername} onChange={(e) => setInviteUsername(e.target.value)} />
                <button className="btn btn-primary btn-sm" onClick={() => handleInvite(selectedTeam.id)} disabled={!inviteUsername.trim()}>
                  <Mail size={14} /> Send Invite
                </button>
              </div>

              {selectedTeam.invitations?.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <div className="eyebrow" style={{ marginBottom: 10 }}>Pending Invitations</div>
                  {selectedTeam.invitations.map((inv) => (
                    <div key={inv.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--text-3)" }}>
                      Invited user: {inv.invited_user?.slice(0, 8)}... — <span className="status-badge pending" style={{ fontSize: 9 }}>Pending</span>
                    </div>
                  ))}
                </div>
              )}
            </HudCard>
          </div>
        </div>
      ) : (
        <div className="grid grid-3">
          {teams.map((t) => (
            <HudCard key={t.id} className="t-card" style={{ cursor: "pointer" }} onClick={() => fetchTeamDetail(t.id)}>
              <div className="t-body">
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                  <div className="nav-avatar" style={{ width: 40, height: 40, fontSize: 14 }}>{t.tag}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontFamily: "var(--heading)" }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-4)" }}>{t.member_count} members</div>
                  </div>
                </div>
                <div className="t-meta">
                  <span>{t.region}</span>
                  <span className="accent-text">{t.captain_name}</span>
                </div>
              </div>
            </HudCard>
          ))}
          {teams.length === 0 && <div className="empty-state" style={{ gridColumn: "1/-1" }}>No teams found. Create the first one!</div>}
        </div>
      )}

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h2 className="modal-title">Create Team</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>X</button>
            </div>
            <form onSubmit={handleCreateTeam}>
              <label className="field"><span>Team Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Team Alpha" /></label>
              <label className="field"><span>Tag (2-5 chars)</span><input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value.toUpperCase() })} required maxLength={5} placeholder="e.g. ALP" /></label>
              <label className="field"><span>Region</span><input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="e.g. Europe" /></label>
              <label className="field"><span>Description</span><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} style={{ resize: "vertical" }} /></label>
              <div className="btn-row">
                <button className="btn btn-primary" type="submit">Create Team</button>
                <button className="btn btn-outline" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
