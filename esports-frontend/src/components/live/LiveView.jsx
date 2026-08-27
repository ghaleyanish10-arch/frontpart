import { useState, useEffect } from "react";
import { ArrowLeft, Play, Radio } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import Spinner from "../common/Spinner.jsx";
import { matchesApi } from "../../services/api.js";

export default function LiveView({ nav, initialMatch }) {
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(initialMatch || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    matchesApi.list()
      .then((res) => {
        if (cancel) return;
        const data = res.data || [];
        setMatches(data);
        if (!activeMatch && data.length > 0) setActiveMatch(data[0]);
      })
      .catch((err) => { if (!cancel) setError(err.error || "Failed to load matches"); })
      .finally(() => { if (!cancel) setLoading(false); });
    return () => { cancel = true; };
  }, []);

  const isLive = activeMatch?.status === "live";
  const teamA = activeMatch?.team1_name || "TBD";
  const teamB = activeMatch?.team2_name || "TBD";

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>
      <div className="page-head">
        <h1 className="display-lg">LIVE BROADCASTS</h1>
        <p className="lede muted">Pick a match to follow the score, stats, and stream.</p>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : matches.length === 0 ? (
        <div className="empty-state">No matches scheduled yet. Check back soon.</div>
      ) : (
        <div className="live-layout">
          {activeMatch && (
            <HudCard className="player-card">
              <div className="player-stage">
                {isLive ? (
                  <>
                    <span className="badge-live absolute">LIVE</span>
                    <div className="play-pulse">
                      <Play size={28} fill="currentColor" />
                    </div>
                  </>
                ) : (
                  <div className="starts-at">
                    <Radio size={22} />
                    <span>{activeMatch.match_date ? new Date(activeMatch.match_date).toLocaleString() : "Scheduled"}</span>
                  </div>
                )}
              </div>

              <div className="score-head">
                <span className="score-title">
                  {activeMatch.game_name} — {activeMatch.tournament_title || "MATCH"}
                </span>
              </div>
              <div className="score-row">
                <div className="score-team">
                  <div className="team-avatar">{teamA[0]}</div>
                  <span>{teamA}</span>
                </div>
                <div className="score-num">
                  <span className="accent-text">{activeMatch.team1_score ?? 0}</span>
                  <span className="score-dash">–</span>
                  {activeMatch.team2_score ?? 0}
                </div>
                <div className="score-team">
                  <div className="team-avatar">{teamB[0]}</div>
                  <span>{teamB}</span>
                </div>
              </div>

              <div className="stat-strip">
                <div className="stat-cell">
                  <span className="eyebrow">Format</span>
                  <span>Best of {activeMatch.best_of || 3}</span>
                </div>
                <div className="stat-cell">
                  <span className="eyebrow">Status</span>
                  <span>{activeMatch.status || "—"}</span>
                </div>
                <div className="stat-cell">
                  <span className="eyebrow">Date</span>
                  <span>{activeMatch.match_date ? new Date(activeMatch.match_date).toLocaleDateString() : "—"}</span>
                </div>
              </div>
            </HudCard>
          )}

          <div className="live-sidebar">
            <span className="eyebrow">ALL MATCHES</span>
            {matches.map((match) => (
              <button
                key={match.id}
                className={`match-row ${activeMatch?.id === match.id ? "match-row-active" : ""}`}
                onClick={() => setActiveMatch(match)}
              >
                <span className={`dot ${match.status === "live" ? "dot-live" : "dot-idle"}`} />
                <div className="match-row-copy">
                  <span className="match-row-title">
                    {match.game_name} · {match.tournament_title || "MATCH"}
                  </span>
                  <span className="match-row-sub">
                    {match.team1_name || "TBD"} vs {match.team2_name || "TBD"}
                  </span>
                </div>
                <span className="match-row-tag">
                  {match.status === "live"
                    ? `${match.team1_score ?? 0}-${match.team2_score ?? 0}`
                    : match.match_date
                      ? new Date(match.match_date).toLocaleDateString()
                      : "—"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
