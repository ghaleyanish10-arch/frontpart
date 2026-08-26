import { useState } from "react";
import { ArrowLeft, Calendar, Users, Swords, Gamepad2, Check } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Tag from "../common/Tag.jsx";
import { registerForTournament } from "../../services/api.js";

/**
 * Full detail panel for a single tournament, including registration CTA.
 *
 * @param {object} t - tournament record
 * @param {() => void} onBack
 * @param {boolean} registered - whether the current user is registered
 * @param {() => void} onRegister
 */
export default function TournamentDetail({ t, onBack, registered, onRegister }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Handle both static data shape AND API data shape
  const tag = t.tag || t.game_name || "TOURNAMENT";
  const title = t.title || "Untitled";
  const desc = t.desc || t.description || "";
  const prize = t.prize || t.prize_pool || "$0";
  const date = t.date || (t.start_date
    ? new Date(t.start_date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "TBD");
  const teams = t.teams || t.max_teams || "0";
  const format = t.format || "Single Elimination";
  const game = t.game || t.game_name || "Game";
  const status = t.status || "Open";
  const isInviteOnly = status === "Invite only" || status === "invite_only";

  async function handleRegister() {
    if (registered || isInviteOnly) return;
    setLoading(true);
    setError("");

    try {
      await registerForTournament(t.id, {
        name: localStorage.getItem("username") || "Player",
        email: localStorage.getItem("email") || "player@example.com",
      });
      onRegister(); // Tell parent to update UI to "registered"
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
            <h1 className="h2">{title}</h1>
            <p className="lede muted">{desc}</p>
          </div>
          <div className="detail-prize">
            <span className="eyebrow">PRIZE POOL</span>
            <span className="accent-text big-num">{prize.replace(" PRIZE POOL", "")}</span>
          </div>
        </div>

        <div className="detail-stats">
          <div className="stat">
            <Calendar size={16} />
            <span>{date}</span>
          </div>
          <div className="stat">
            <Users size={16} />
            <span>{teams} teams</span>
          </div>
          <div className="stat">
            <Swords size={16} />
            <span>{format}</span>
          </div>
          <div className="stat">
            <Gamepad2 size={16} />
            <span>{game}</span>
          </div>
        </div>

        {error && <p className="field-error" style={{ marginTop: 12 }}>{error}</p>}

        <div className="detail-footer">
          <span className={`status-pill ${isInviteOnly ? "muted-pill" : ""}`}>{status}</span>
          <button
            className={`btn ${registered ? "btn-outline" : "btn-primary"}`}
            disabled={(isInviteOnly && !registered) || loading}
            onClick={handleRegister}
          >
            {loading ? (
              "REGISTERING..."
            ) : registered ? (
              <>
                <Check size={14} /> REGISTERED
              </>
            ) : isInviteOnly ? (
              "INVITE ONLY"
            ) : (
              "REGISTER NOW"
            )}
          </button>
        </div>
      </HudCard>
    </section>
  );
}