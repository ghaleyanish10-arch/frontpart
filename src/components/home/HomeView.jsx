import { useEffect, useState } from "react";
import { Play, ChevronRight } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import LiveTicker from "../common/LiveTicker.jsx";
import TournamentCard from "./TournamentCard.jsx";
import { TOURNAMENTS } from "../../data/tournaments.js";
import { GAMES } from "../../data/games.js";
import { getMatches, getTournaments } from "../../services/api.js";

const FEATURED_COUNT = 3;

/**
 * Landing page: hero banner, headline live score, featured tournaments,
 * supported titles band, and a closing call-to-action.
 *
 * @param {(view: string) => void} nav
 * @param {(tournament: object) => void} openTournament
 */
export default function HomeView({ nav, openTournament }) {
  const [liveMatch, setLiveMatch] = useState(null);
  const [apiTournaments, setApiTournaments] = useState([]);

  useEffect(() => {
    // Fetch live match for hero scorecard
    getMatches("live")
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setLiveMatch(res.data[0]);
        }
      })
      .catch((err) => console.error("Live match error:", err));

    // Fetch upcoming tournaments
    getTournaments("upcoming")
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setApiTournaments(res.data.slice(0, FEATURED_COUNT));
        }
      })
      .catch((err) => console.error("Tournaments error:", err));
  }, []);

  // Use API data if available, fallback to static file
  const featuredTournaments =
    apiTournaments.length > 0 ? apiTournaments : TOURNAMENTS.slice(0, FEATURED_COUNT);

  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-inner">
          <div className="hero-copy">
            <h1 className="display">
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

          <HudCard className="score-card">
            <div className="score-head">
              <span className="score-title">
                {liveMatch
                  ? liveMatch.tournament_title || "VALORANT CHAMPIONSHIP"
                  : "VALORANT CHAMPIONSHIP"}
              </span>
              <span className="badge-live">LIVE</span>
            </div>
            <div className="score-round">GRAND FINAL</div>
            <div className="score-row">
              <div className="score-team">
                <div className="team-avatar">
                  {liveMatch ? (liveMatch.team1_name?.charAt(0) || "A") : "A"}
                </div>
                <span>
                  {liveMatch ? liveMatch.team1_name || "TEAM ALPHA" : "TEAM ALPHA"}
                </span>
              </div>
              <div className="score-num">
                <span className="accent-text">
                  {liveMatch ? liveMatch.team1_score : "2"}
                </span>
                <span className="score-dash">–</span>
                {liveMatch ? liveMatch.team2_score : "1"}
              </div>
              <div className="score-team">
                <div className="team-avatar">
                  {liveMatch ? (liveMatch.team2_name?.charAt(0) || "N") : "N"}
                </div>
                <span>
                  {liveMatch ? liveMatch.team2_name || "TEAM NOVA" : "TEAM NOVA"}
                </span>
              </div>
            </div>
            <button className="btn btn-block" onClick={() => nav("live")}>
              ENTER STREAM
            </button>
          </HudCard>
        </div>
      </section>

      <LiveTicker onWatch={() => nav("live")} />

      <section className="section">
        <div className="section-head">
          <h2 className="h2">FEATURED TOURNAMENTS</h2>
          <button className="link-btn" onClick={() => nav("tournaments")}>
            VIEW ALL <ChevronRight size={14} />
          </button>
        </div>
        <div className="grid grid-3">
          {featuredTournaments.map((tournament) => (
            <TournamentCard
              key={tournament.id}
              t={tournament}
              onOpen={() => openTournament(tournament, "tournaments")}
            />
          ))}
        </div>
      </section>

      <section className="titles-band">
        <span className="eyebrow">SUPPORTED TITLES</span>
        <div className="titles-row">
          {GAMES.map((game) => (
            <span key={game} className="title-name">
              {game}
            </span>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2 className="h2 big">READY TO COMPETE?</h2>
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