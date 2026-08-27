import { Play, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import HudCard from "../common/HudCard.jsx";
import Spinner from "../common/Spinner.jsx";
import LiveTicker from "../common/LiveTicker.jsx";
import TournamentCard from "./TournamentCard.jsx";
import { tournamentsApi, gamesApi, matchesApi } from "../../services/api.js";

const FEATURED_COUNT = 3;

export default function HomeView({ nav, openTournament }) {
  const [tournaments, setTournaments] = useState([]);
  const [games, setGames] = useState([]);
  const [liveMatch, setLiveMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    setLoading(true);

    Promise.allSettled([
      tournamentsApi.list("status=upcoming"),
      gamesApi.list(),
      matchesApi.list("status=live"),
    ]).then(([tRes, gRes, mRes]) => {
      if (cancel) return;
      if (tRes.status === "fulfilled") setTournaments(tRes.value.data || []);
      if (gRes.status === "fulfilled") setGames((gRes.value.data || []).map((g) => g.name));
      if (mRes.status === "fulfilled") {
        const matches = mRes.value.data || [];
        setLiveMatch(matches[0] || null);
      }
      setLoading(false);
    });

    return () => { cancel = true; };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-inner">
          <div className="hero-copy">
            <h1 className="display-hero">
              THE NEXT
              <br />
              GENERATION OF
              <br />
              ESPORTS
              <br />
              <span className="accent-text">STARTS HERE.</span>
            </h1>
            <p className="lede">Compete. Watch. Rise.</p>
            <div className="btn-row">
              <button className="btn btn-primary" onClick={() => nav("tournaments")}>
                EXPLORE TOURNAMENTS
              </button>
              <button className="btn btn-outline" onClick={() => nav("live")}>
                <Play size={14} fill="currentColor" /> WATCH LIVE
              </button>
            </div>
          </div>

          {loading ? (
            <div className="score-card-placeholder"><Spinner size={20} text="" /></div>
          ) : liveMatch ? (
            <HudCard className="score-card">
              <div className="score-head">
                <span className="score-title">{liveMatch.game_name}</span>
                <span className="badge-live">LIVE</span>
              </div>
              <div className="score-round">
                {liveMatch.tournament_title || "LIVE MATCH"}
              </div>
              <div className="score-row">
                <div className="score-team">
                  <div className="team-avatar">{liveMatch.team1_name?.[0] || "?"}</div>
                  <span>{liveMatch.team1_name || "TBD"}</span>
                </div>
                <div className="score-num">
                  <span className="accent-text">{liveMatch.team1_score ?? 0}</span>
                  <span className="score-dash">–</span>
                  {liveMatch.team2_score ?? 0}
                </div>
                <div className="score-team">
                  <div className="team-avatar">{liveMatch.team2_name?.[0] || "?"}</div>
                  <span>{liveMatch.team2_name || "TBD"}</span>
                </div>
              </div>
              <button className="btn btn-block" onClick={() => nav("live")}>
                ENTER STREAM
              </button>
            </HudCard>
          ) : null}
        </div>
      </section>

      <LiveTicker liveMatch={liveMatch} onWatch={() => nav("live")} />

      <section className="section">
        <div className="section-head">
          <h2 className="display-lg">FEATURED TOURNAMENTS</h2>
          <button className="link-btn" onClick={() => nav("tournaments")}>
            VIEW ALL <ChevronRight size={14} />
          </button>
        </div>
        {loading ? (
          <Spinner />
        ) : tournaments.length === 0 ? (
          <div className="empty-state">No upcoming tournaments yet. Check back soon.</div>
        ) : (
          <div className="grid grid-3">
            {tournaments.slice(0, FEATURED_COUNT).map((t) => (
              <TournamentCard key={t.id} t={t} onOpen={() => openTournament(t)} />
            ))}
          </div>
        )}
      </section>

      <section className="titles-band">
        <span className="eyebrow">SUPPORTED TITLES</span>
        <div className="titles-row">
          {loading ? (
            <Spinner size={16} text="" />
          ) : games.length > 0 ? (
            games.map((game) => (
              <span key={game} className="title-name">{game}</span>
            ))
          ) : (
            <span className="eyebrow">No games available</span>
          )}
        </div>
      </section>

      <section className="cta-band">
        <h2 className="display-lg">READY TO COMPETE?</h2>
        <p className="lede muted">
          Join thousands of players and teams competing daily. Your legacy starts here.
        </p>
        <button className="btn btn-primary" onClick={() => nav("community")}>
          JOIN THE COMMUNITY
        </button>
      </section>
    </>
  );
}
