import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { getMatches } from "../../services/api";

/**
 * Slim ticker banner announcing the current headline live match.
 */
export default function LiveTicker({ onWatch }) {
  const [match, setMatch] = useState(null);

  useEffect(() => {
    getMatches("live")
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setMatch(res.data[0]);
        }
      })
      .catch((err) => console.error("Ticker fetch error:", err));
  }, []);

  return (
    <div className="ticker">
      <div className="ticker-track">
        <div className="ticker-left">
          <span className="dot-live" />
          <span className="ticker-live-label">LIVE NOW</span>
          <span className="ticker-sep">·</span>
          <span className="ticker-text">
            {match ? (
              <>
                {match.tournament_title || "LIVE MATCH"}: {match.team1_name}{" "}
                <b>{match.team1_score}</b> : <b>{match.team2_score}</b> {match.team2_name}
              </>
            ) : (
              <>
                VALORANT CHAMPIONSHIP: TEAM ALPHA <b>2</b> : <b>1</b> TEAM NOVA
              </>
            )}
          </span>
          <span className="ticker-sep">·</span>
          <span className="ticker-text">WORLD INVITATIONAL — REGISTRATION OPEN</span>
          <span className="ticker-sep">·</span>
          <span className="ticker-text">COMMUNITY CUP — FREE ENTRIES</span>
        </div>
      </div>
      <button className="ticker-cta" onClick={onWatch}>
        WATCH LIVE <ChevronRight size={14} />
      </button>
    </div>
  );
}