import { useState, useEffect } from "react";
import { ArrowLeft, Calendar, Users, Swords, Gamepad2, Check, ChevronRight } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Tag from "../common/Tag.jsx";
import { registerForTournament, getProfile } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function TournamentDetail({ t, onBack, registered, onRegister }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userTeams, setUserTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    if (user && !registered) {
      getProfile()
        .then((res) => {
          const teams = (res.teams || []).filter((team) => team.role === "captain");
          setUserTeams(teams);
          if (teams.length > 0) setSelectedTeam(teams[0].id);
        })
        .catch(() => {});
    }
  }, [user, registered]);

  const tag = t.tag || t.game_name || "TOURNAMENT";
  const title = t.title || "Untitled";
  const desc = t.desc || t.description || "";
  const prize = t.prize || t.prize_pool || "$0";
  const date = t.date || (t.start_date
    ? new Date(t.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "TBD");
  const teams = t.teams || t.max_teams || "0";
  const format = t.format ? t.format.replace(/_/g, " ").toUpperCase() : "SINGLE ELIMINATION";
  const game = t.game || t.game_name || "Game";
  const status = t.status ? t.status.replace(/_/g, " ") : "Open";
  const isInviteOnly = status === "Invite only" || status === "invite only";

  async function handleRegister() {
    if (registered || isInviteOnly || !selectedTeam) return;
    setLoading(true);
    setError("");

    try {
      await registerForTournament(t.id, { teamId: selectedTeam });
      onRegister();
    } catch (err) {
      setError(err.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={14} /> BACK TO TOURNAMENTS
      </button>

      <HudCard className="detail-card">
        <div className="detail-head">
          <div>
            <Tag>{tag}</Tag>
            <h1 className="h2" style={{ marginTop: 12 }}>{title}</h1>
            <p className="lede muted" style={{ marginTop: 8 }}>{desc}</p>
          </div>
          <div className="detail-prize">
            <span className="eyebrow">PRIZE POOL</span>
            <span className="accent-text big-num">{prize.replace(" PRIZE POOL", "")}</span>
          </div>
        </div>

        <div className="detail-stats">
          <div className="stat"><Calendar size={16} /><span>{date}</span></div>
          <div className="stat"><Users size={16} /><span>{teams} teams</span></div>
          <div className="stat"><Swords size={16} /><span>{format}</span></div>
          <div className="stat"><Gamepad2 size={16} /><span>{game}</span></div>
        </div>

        {error && <p className="field-error" style={{ marginTop: 12 }}>{error}</p>}

        <div className="detail-footer">
          <span className={`status-pill ${isInviteOnly ? "muted-pill" : ""}`}>{status}</span>

          {registered ? (
            <button className="btn btn-outline" onClick={onRegister}>
              <Check size={14} /> REGISTERED
            </button>
          ) : isInviteOnly ? (
            <button className="btn btn-outline" disabled>INVITE ONLY</button>
          ) : !user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 13, color: "var(--text-3)" }}>Sign up to register your team.</span>
            </div>
          ) : userTeams.length === 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, color: "var(--text-3)" }}>You need a team to register. Create one first.</span>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <select
                className="chip"
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                style={{ background: "var(--surface-2)", color: "var(--text)", cursor: "pointer", padding: "9px 14px", minWidth: 180 }}
              >
                {userTeams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
              <button className="btn btn-primary" disabled={loading || !selectedTeam} onClick={handleRegister}>
                {loading ? "REGISTERING..." : "REGISTER NOW"}
              </button>
            </div>
          )}
        </div>
      </HudCard>
    </section>
  );
}