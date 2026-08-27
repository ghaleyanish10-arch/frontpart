import { useState, useEffect } from "react";
import {
  ArrowLeft, Save, Shield, Calendar, Mail, User, Trophy, Loader2,
  Gamepad2, Plus, X, Link, Users, ExternalLink
} from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Spinner from "../common/Spinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  profileApi, registrationApi, gameAccountsApi, gamesApi, teamsApi
} from "../../services/api.js";

const PLATFORMS = [
  { value: "steam", label: "Steam" },
  { value: "riot", label: "Riot" },
  { value: "epic", label: "Epic Games" },
  { value: "xbox", label: "Xbox" },
  { value: "psn", label: "PlayStation" },
  { value: "discord", label: "Discord" },
  { value: "battlenet", label: "Battle.net" },
];

export default function ProfileView({ nav }) {
  const { user, logout } = useAuth();
  const [form, setForm] = useState({ username: "", email: "" });
  const [registrations, setRegistrations] = useState([]);
  const [gameAccounts, setGameAccounts] = useState([]);
  const [teams, setTeams] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [profileError, setProfileError] = useState(null);

  const [newAccount, setNewAccount] = useState({ platform: "steam", platform_id: "", display_name: "" });
  const [addingAccount, setAddingAccount] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancel = false;
    setLoading(true);

    Promise.allSettled([
      profileApi.get(),
      gameAccountsApi.list(),
      gamesApi.list(),
      teamsApi.list(),
    ]).then(([pRes, gaRes, gRes, tRes]) => {
      if (cancel) return;
      if (pRes.status === "fulfilled") {
        const d = pRes.value.data;
        setForm({ username: d.username || "", email: d.email || "" });
      } else {
        setForm({ username: user.username || "", email: user.email || "" });
      }
      if (gaRes.status === "fulfilled") setGameAccounts(gaRes.value.data || []);
      if (gRes.status === "fulfilled") setGames(gRes.value.data || []);
      if (tRes.status === "fulfilled") setTeams(tRes.value.data || []);
    }).catch(() => {
      if (!cancel) setForm({ username: user.username || "", email: user.email || "" });
    }).finally(() => { if (!cancel) setLoading(false); });

    return () => { cancel = true; };
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.username.trim() || form.username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError("Enter a valid email address.");
      return;
    }
    setSaving(true);
    try {
      await profileApi.update({ username: form.username.trim(), email: form.email.trim() });
      setSuccess("PROFILE UPDATED SUCCESSFULLY.");
    } catch (err) {
      setError(err.message || err.error || "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAccount(e) {
    e.preventDefault();
    if (!newAccount.platform_id.trim()) return;
    setAddingAccount(true);
    try {
      const res = await gameAccountsApi.add(newAccount);
      setGameAccounts((prev) => [...prev, { ...newAccount, id: res.id, is_verified: 0 }]);
      setNewAccount({ platform: "steam", platform_id: "", display_name: "" });
    } catch (err) {
      setError(err.error || "Failed to add game account.");
    } finally {
      setAddingAccount(false);
    }
  }

  async function handleRemoveAccount(id) {
    try {
      await gameAccountsApi.remove(id);
      setGameAccounts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.error || "Failed to remove account.");
    }
  }

  if (!user) {
    return (
      <section className="section page-head-section">
        <button className="back-link" onClick={() => nav("home")}>
          <ArrowLeft size={14} /> BACK TO HOME
        </button>
        <HudCard className="confirm-card">
          <div className="confirm-icon"><Shield size={26} /></div>
          <h1 className="h2">AUTHENTICATION REQUIRED</h1>
          <p className="lede muted">Log in to access your player dossier.</p>
          <div className="btn-row center">
            <button className="btn btn-primary" onClick={() => nav("community")}>LOG IN</button>
          </div>
        </HudCard>
      </section>
    );
  }

  const initials = (form.username || "??").slice(0, 2).toUpperCase();
  const joinDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short" })
    : "\u2014";

  const myTeams = teams.filter((t) => t.captain_id === user.id);

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>
      <div className="page-head">
        <h1 className="display-lg">PLAYER DOSSIER</h1>
        <p className="lede muted">Your identity in the arena. Manage credentials, linked accounts, and teams.</p>
      </div>

      {loading ? (
        <Spinner />
      ) : profileError ? (
        <div className="error-state">{profileError}</div>
      ) : (
        <div className="profile-layout">
          {/* LEFT: Identity */}
          <div className="profile-identity-col">
            <HudCard className="profile-monument">
              <div className="profile-avatar-wrap">
                <div className="profile-avatar">
                  {user.avatar ? (
                    <img src={user.avatar} alt={form.username} />
                  ) : (
                    <span className="profile-avatar-text">{initials}</span>
                  )}
                </div>
                <div className="profile-avatar-ring" />
                <div className="profile-avatar-glow" />
              </div>

              <h2 className="profile-name">{form.username.toUpperCase()}</h2>
              <p className="eyebrow">{user.role === "admin" ? "ADMINISTRATOR" : user.role === "captain" ? "TEAM CAPTAIN" : "COMPETITOR"}</p>

              <div className="profile-meta-row">
                <div className="profile-meta-item">
                  <Mail size={13} />
                  <span>{form.email}</span>
                </div>
                <div className="profile-meta-item">
                  <Calendar size={13} />
                  <span>JOINED {joinDate}</span>
                </div>
                <div className="profile-meta-item">
                  <Shield size={13} />
                  <span>{user.role === "admin" ? "ELEVATED" : user.role === "captain" ? "CAPTAIN" : "STANDARD"}</span>
                </div>
              </div>

              <div className="profile-id-bar">
                <span className="eyebrow">PLAYER ID</span>
                <span className="profile-id-num">#{String(user.id).padStart(6, "0")}</span>
              </div>
            </HudCard>

            {/* Game Accounts Card */}
            <HudCard className="profile-form-card">
              <div className="profile-section-head">
                <h3 className="h2">LINKED ACCOUNTS</h3>
                <span className="eyebrow">GAME PROFILES</span>
              </div>

              {gameAccounts.length > 0 ? (
                <div className="game-accounts-list">
                  {gameAccounts.map((a) => (
                    <div key={a.id} className="game-account-item">
                      <div className="game-account-info">
                        <span className="tag">{PLATFORMS.find((p) => p.value === a.platform)?.label || a.platform}</span>
                        <span className="game-account-name">{a.display_name || a.platform_id}</span>
                        {a.is_verified ? (
                          <span className="verified-badge">VERIFIED</span>
                        ) : (
                          <span className="muted" style={{ fontSize: 10 }}>UNVERIFIED</span>
                        )}
                      </div>
                      <button className="btn-icon" onClick={() => handleRemoveAccount(a.id)} title="Remove">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted" style={{ fontSize: 12, marginBottom: 12 }}>NO LINKED GAME ACCOUNTS.</p>
              )}

              <form onSubmit={handleAddAccount} className="game-account-form">
                <select
                  value={newAccount.platform}
                  onChange={(e) => setNewAccount((p) => ({ ...p, platform: e.target.value }))}
                  className="field-select"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
                <input
                  value={newAccount.platform_id}
                  onChange={(e) => setNewAccount((p) => ({ ...p, platform_id: e.target.value }))}
                  placeholder="Username / ID"
                  className="field-input-sm"
                  required
                />
                <input
                  value={newAccount.display_name}
                  onChange={(e) => setNewAccount((p) => ({ ...p, display_name: e.target.value }))}
                  placeholder="Display name (optional)"
                  className="field-input-sm"
                />
                <button className="btn btn-primary btn-sm" type="submit" disabled={addingAccount}>
                  {addingAccount ? <Loader2 size={13} className="spin" /> : <><Plus size={13} /> ADD</>}
                </button>
              </form>
            </HudCard>
          </div>

          {/* RIGHT: Settings */}
          <div className="profile-settings-col">
            <HudCard className="profile-form-card">
              <div className="profile-section-head">
                <h3 className="h2">ACCOUNT DETAILS</h3>
                <span className="eyebrow">CREDENTIALS</span>
              </div>
              <form onSubmit={handleSave}>
                <label className="field">
                  <span>PLAYER NAME</span>
                  <input
                    value={form.username}
                    onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                    placeholder="e.g. shadowfrag"
                  />
                </label>
                <label className="field">
                  <span>EMAIL ADDRESS</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                  />
                </label>
                {error && <p className="field-error profile-field-error">{error}</p>}
                {success && <p className="profile-success">{success}</p>}
                <button className="btn btn-primary btn-block" type="submit" disabled={saving}>
                  {saving ? <><Loader2 size={14} className="spin" /> SAVING...</> : <><Save size={14} /> SAVE CHANGES</>}
                </button>
              </form>
            </HudCard>

            {/* My Teams */}
            <HudCard className="profile-form-card">
              <div className="profile-section-head">
                <h3 className="h2">MY TEAMS</h3>
                <span className="eyebrow">SQUADS</span>
              </div>
              {myTeams.length > 0 ? (
                <div className="profile-reg-list">
                  {myTeams.map((t) => (
                    <div key={t.id} className="profile-reg-item">
                      <span className="t-title">{t.name}</span>
                      <span className="tag">{t.game_name || "UNASSIGNED"}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="profile-empty">
                  <Users size={20} />
                  <p>NO TEAMS YET.</p>
                  <p className="muted" style={{ fontSize: 11 }}>Create or join a team to start competing.</p>
                </div>
              )}
            </HudCard>

            {/* Registrations */}
            <HudCard className="profile-form-card">
              <div className="profile-section-head">
                <h3 className="h2">ACTIVE REGISTRATIONS</h3>
                <span className="eyebrow">TOURNAMENTS</span>
              </div>
              {registrations.length === 0 ? (
                <div className="profile-empty">
                  <Trophy size={20} />
                  <p>NO TOURNAMENTS REGISTERED YET.</p>
                  <button className="btn btn-outline btn-sm" onClick={() => nav("tournaments")}>ENTER THE ARENA</button>
                </div>
              ) : (
                <div className="profile-reg-list">
                  {registrations.map((r) => (
                    <div key={r.id} className="profile-reg-item">
                      <span className="t-title">{r.tournament_title}</span>
                      <span className={`status-pill ${r.status === "approved" ? "" : "muted-pill"}`}>{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </HudCard>

            <div className="profile-danger-zone">
              <button className="btn btn-outline btn-sm" onClick={logout}>LOG OUT</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
