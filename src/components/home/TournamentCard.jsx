import { Gamepad2 } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Tag from "../common/Tag.jsx";

/**
 * Compact preview card for a single tournament.
 *
 * @param {object} t - tournament record
 * @param {() => void} onOpen - opens the tournament detail view
 */
export default function TournamentCard({ t, onOpen }) {
  // Handle both static data shape AND API data shape
  const tag = t.tag || t.game_name || "TOURNAMENT";
  const title = t.title || "Untitled";
  const desc = t.desc || t.description || "";
  const date = t.date || (t.start_date
    ? new Date(t.start_date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "TBD");
  const prize = t.prize || t.prize_pool || "$0";

  return (
    <HudCard className="t-card">
      <div className="t-thumb">
        <Tag>{tag}</Tag>
        <div className="t-thumb-glow" />
        <Gamepad2 className="t-thumb-icon" size={28} />
      </div>
      <div className="t-body">
        <h3 className="t-title">{title}</h3>
        <p className="t-desc">{desc}</p>
        <div className="t-meta">
          <span>{date}</span>
          <span className="accent-text">{prize}</span>
        </div>
        <button className="btn btn-outline btn-block btn-sm" onClick={onOpen}>
          VIEW DETAILS
        </button>
      </div>
    </HudCard>
  );
}