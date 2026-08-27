import { ChevronRight } from "lucide-react";

export default function LiveTicker({ liveMatch, onWatch }) {
  const teamA = liveMatch?.team1_name || "TEAM ALPHA";
  const teamB = liveMatch?.team2_name || "TEAM NOVA";
  const scoreA = liveMatch?.team1_score ?? 2;
  const scoreB = liveMatch?.team2_score ?? 1;
  const game = liveMatch?.game_name || "VALORANT CHAMPIONSHIP";

  return (
    <div className="ticker">
      <div className="ticker-left">
        <span className="dot-live" />
        <span className="ticker-live-label">LIVE NOW</span>
        <span className="ticker-sep">·</span>
        <span className="ticker-text">
          {game}: {teamA} <b>{scoreA}</b> : <b>{scoreB}</b> {teamB}
        </span>
      </div>
      <button className="link-btn" onClick={onWatch}>
        WATCH LIVE <ChevronRight size={14} />
      </button>
    </div>
  );
}
