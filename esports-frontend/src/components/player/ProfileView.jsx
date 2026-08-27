import { useState, useEffect } from "react";
import { ArrowLeft, Plus, UserPlus, Trash2, Settings, ExternalLink } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import HudCard from "../common/HudCard.jsx";

export default function ProfileView({ nav }) {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [gameAccounts, setGameAccounts] = useState([]);
  const [teams, setTeams] = useState([]);
  const [showAddGame, setShowAddGame] = useState(false);
  const [gameForm, setGameForm] = useState({ platform: "steam", platform_id: "", display_name: "" });
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ display_name: "", bio: "", region: "" });

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://192.168.1.103/esports-backend/api/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setProfile(data.user);
      setGameAccounts(data.game_accounts || []);
      setTeams(data.teams || []);
      setEditForm({
        display_name: data.user?.display_name || "",
        bio: data.user?.bio || "",
        region: data.user?.region || "",
      });
    } catch (err) {
      console.error("Profile fetch error:", err);
    }
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await fetch("http://192.168.1.103/esports-backend/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(editForm),
      });
      setEditMode(false);
      fetchProfile();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddGameAccount(e) {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await fetch("http://192.168.1.103/esports-backend/api/profile/game-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(gameForm),
      });
      setShowAddGame(false);
      setGameForm({ platform: "steam", platform_id: "", display_name: "" });
      fetchProfile();
    } catch (err) {
      console.error(err);
    }
  }

  if (!profile) return <div className="empty-state">Loading profile...</div>;

  const roleDisplay = { public: "Spectator", player: "Player", team_captain: "Team Captain", admin: "Admin", super_admin: "Super Admin" };

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>

      <div className="profile-layout">
        <HudCard className="profile-card">
          <div className="profile-avatar">{profile.username?.[0]?.toUpperCase()}</div>
          <div className="profile-name">{profile.display_name || profile.username}</div>
          <div className="profile-role">{roleDisplay[profile.role] || profile.role}</div>
          {profile.is_verified && <span className="status-badge verified" style={{ marginTop: 8 }}>Verified</span>}

          <div style={{ marginTop: 20, padding: "16px 0", borderTop: "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: "var(--text-4)" }}>Email</span>
              <span style={{ fontSize: 12 }}>{profile.email}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: "var(--text-4)" }}>Region</span>
              <span style={{ fontSize: 12 }}>{profile.region || "Not set"}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: "var(--text-4)" }}>Joined</span>
              <span style={{ fontSize: 12 }}>{new Date(profile.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          {profile.bio && <p style={{ fontSize: 13, color: "var(--text-3)", marginTop: 12 }}>{profile.bio}</p>}

          <div style={{ marginTop: 20, display: "flex", gap: 8, flexDirection: "column" }}>
            <button className="btn btn-outline btn-block btn-sm" onClick={() => setEditMode(true)}>
              <Settings size={14} /> Edit Profile
            </button>
            {(user?.role === "admin" || user?.role === "super_admin") && (
              <button className="btn btn-primary btn-block btn-sm" onClick={() => nav("admin")}>
                Admin Panel
              </button>
            )}
          </div>
        </HudCard>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <HudCard>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 className="h3">Game Accounts</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setShowAddGame(true)}>
                <Plus size={14} /> Link Account
              </button>
            </div>
            {gameAccounts.length === 0 ? (
              <p style={{ fontSize: 13, color: "var(--text-4)" }}>No game accounts linked yet. Connect your Steam, Riot, Discord, or other accounts.</p>
            ) : (
              gameAccounts.map((ga) => (
                <div key={ga.id} className="game-account-row">
                  <span className="game-platform">{ga.platform}</span>
                  <span className="game-id">{ga.display_name || ga.platform_id}</span>
                  {ga.is_verified && <span className="status-badge verified" style={{ fontSize: 9 }}>Verified</span>}
                </div>
              ))
            )}
          </HudCard>

          <HudCard>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 className="h3">My Teams</h3>
              {user?.role !== "team_captain" && (
                <button className="btn btn-outline btn-sm" onClick={() => nav("teams")}>
                  <UserPlus size={14} /> Create Team
                </button>
              )}
            </div>
            {teams.length === 0 ? (
              <p style={{ fontSize: 13, color: "var(--text-4)" }}>You're not on any teams yet.</p>
            ) : (
              teams.map((t) => (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div className="nav-avatar" style={{ width: 32, height: 32, fontSize: 11 }}>{t.tag}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-4)" }}>{t.role}</div>
                  </div>
                  <button className="btn btn-ghost btn-sm">Manage</button>
                </div>
              ))
            )}
          </HudCard>
        </div>
      </div>

      {editMode && (
        <div className="modal-overlay" onClick={() => setEditMode(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button className="modal-close" onClick={() => setEditMode(false)}>X</button>
            </div>
            <form onSubmit={handleUpdateProfile}>
              <label className="field"><span>Display Name</span><input value={editForm.display_name} onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })} /></label>
              <label className="field"><span>Region</span><input value={editForm.region} onChange={(e) => setEditForm({ ...editForm, region: e.target.value })} placeholder="e.g. Europe" /></label>
              <label className="field"><span>Bio</span><textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} rows={4} style={{ resize: "vertical" }} /></label>
              <div className="btn-row">
                <button className="btn btn-primary" type="submit">Save Changes</button>
                <button className="btn btn-outline" type="button" onClick={() => setEditMode(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddGame && (
        <div className="modal-overlay" onClick={() => setShowAddGame(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 className="modal-title">Link Game Account</h2>
              <button className="modal-close" onClick={() => setShowAddGame(false)}>X</button>
            </div>
            <form onSubmit={handleAddGameAccount}>
              <label className="field"><span>Platform</span>
                <select value={gameForm.platform} onChange={(e) => setGameForm({ ...gameForm, platform: e.target.value })}>
                  {["steam", "riot", "discord", "epic", "faceit"].map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </label>
              <label className="field"><span>Platform ID</span><input value={gameForm.platform_id} onChange={(e) => setGameForm({ ...gameForm, platform_id: e.target.value })} required placeholder="Your Steam ID, Riot ID, etc." /></label>
              <label className="field"><span>In-Game Display Name</span><input value={gameForm.display_name} onChange={(e) => setGameForm({ ...gameForm, display_name: e.target.value })} placeholder="Your in-game name" /></label>
              <div className="btn-row">
                <button className="btn btn-primary" type="submit">Link Account</button>
                <button className="btn btn-outline" type="button" onClick={() => setShowAddGame(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
