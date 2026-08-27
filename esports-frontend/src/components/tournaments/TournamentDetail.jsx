import { useState } from "react";
import { ArrowLeft, Calendar, Users, Swords, Gamepad2, Check } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Tag from "../common/Tag.jsx";
import { registrationApi } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function TournamentDetail({ t, onBack, registered, onRegister }) {
  const { user } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [regMsg, setRegMsg] = useState("");

  const isFull = t.is_full;
  const isOpen = t.status === "upcoming" && !isFull;
  const date = t.start_date
    ? new Date(t.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase() +
      (t.end_date ? " – " + new Date(t.end_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase() : "")
    : "";
  const spotsLeft = t.spots_left ?? (t.max_teams - (t.actual_registered || 0));

  async function handleRegister() {
    if (!user) { setRegMsg("Please log in first."); return; }
    setRegistering(true);
    setRegMsg("");
    try {
      await registrationApi.create({
        tournament_id: t.id,
        player_name: user.username,
        player_email: user.email,
      });
      onRegister();
      setRegMsg("Registration submitted! Pending approval.");
    } catch (err) {
      setRegMsg(err.message || "Registration failed.");
    } finally {
      setRegistering(false);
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
            <Tag>{t.game_name || "TOURNAMENT"}</Tag>
            <h1 className="display-lg">{t.title}</h1>
            <p className="lede muted">{t.description}</p>
          </div>
          <div className="detail-prize">
            <span className="eyebrow">PRIZE POOL</span>
            <span className="accent-text big-num">{(t.prize_pool || "").replace(" PRIZE POOL", "")}</span>
          </div>
        </div>

        <div className="detail-stats">
          <div className="stat">
            <Calendar size={16} />
            <span>{date}</span>
          </div>
          <div className="stat">
            <Users size={16} />
            <span>{t.max_teams} teams ({spotsLeft > 0 ? `${spotsLeft} spots left` : "Full"})</span>
          </div>
          <div className="stat">
            <Swords size={16} />
            <span>{t.game_name || "—"}</span>
          </div>
          <div className="stat">
            <Gamepad2 size={16} />
            <span>{t.status}</span>
          </div>
        </div>

        <div className="detail-footer">
          <span className={`status-pill ${!isOpen ? "muted-pill" : ""}`}>
            {isFull ? "FULL" : isOpen ? "REGISTRATION OPEN" : t.status}
          </span>
          <div className="detail-register-col">
            <button
              className={`btn ${registered ? "btn-outline" : "btn-primary"}`}
              disabled={registered || !isOpen || registering}
              onClick={handleRegister}
            >
              {registered ? (
                <><Check size={14} /> REGISTERED</>
              ) : registering ? (
                "REGISTERING…"
              ) : (
                "REGISTER NOW"
              )}
            </button>
            {regMsg && <span className="eyebrow accent-text">{regMsg}</span>}
          </div>
        </div>
      </HudCard>
    </section>
  );
}
