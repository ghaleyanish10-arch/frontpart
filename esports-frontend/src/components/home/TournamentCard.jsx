import { Gamepad2 } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Tag from "../common/Tag.jsx";

export default function TournamentCard({ t, onOpen }) {
  const tag = t.tag || t.status?.toUpperCase() || "TOURNAMENT";
  const title = t.title || "Tournament";
  const desc = t.description || "";
  const date = t.start_date
    ? new Date(t.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase() +
      (t.end_date ? " – " + new Date(t.end_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase() : "")
    : "";
  const prize = t.prize_pool || "";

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
