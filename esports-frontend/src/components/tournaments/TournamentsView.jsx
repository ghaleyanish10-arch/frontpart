import { useMemo, useState, useEffect } from "react";
import { ArrowLeft, Search } from "lucide-react";
import TournamentCard from "../home/TournamentCard.jsx";
import TournamentDetail from "./TournamentDetail.jsx";
import Spinner from "../common/Spinner.jsx";
import { tournamentsApi } from "../../services/api.js";
import { useDebounce } from "../../hooks/useDebounce.js";

export default function TournamentsView({ nav, initialTournament, registered, toggleRegister }) {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query);
  const [selected, setSelected] = useState(initialTournament || null);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setError(null);
    tournamentsApi.list()
      .then((res) => { if (!cancel) setTournaments(res.data || []); })
      .catch((err) => { if (!cancel) setError(err.error || "Failed to load tournaments"); })
      .finally(() => { if (!cancel) setLoading(false); });
    return () => { cancel = true; };
  }, []);

  useEffect(() => {
    if (initialTournament) setSelected(initialTournament);
  }, [initialTournament]);

  const filteredTournaments = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    return tournaments.filter((t) => {
      const matchesFilter = filter === "ALL" || (t.status || "").toUpperCase() === filter;
      const matchesQuery = (t.title + " " + (t.game_name || "")).toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [filter, debouncedQuery, tournaments]);

  if (selected) {
    return (
      <TournamentDetail
        t={selected}
        onBack={() => setSelected(null)}
        registered={registered.has(selected.id)}
        onRegister={() => toggleRegister(selected.id)}
      />
    );
  }

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>
      <div className="page-head">
        <h1 className="display-lg">TOURNAMENTS</h1>
        <p className="lede muted">Browse every bracket running this season and lock in your seat.</p>
      </div>

      <div className="toolbar">
        <div className="filter-row">
          {["ALL", "REGIONAL", "GLOBAL", "AMATEUR"].map((f) => (
            <button
              key={f}
              className={`chip ${filter === f ? "chip-active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search tournaments or games…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : filteredTournaments.length === 0 ? (
        <div className="empty-state">
          {query || filter !== "ALL"
            ? "No tournaments match your search. Try a different filter."
            : "No tournaments available yet. Check back soon."}
        </div>
      ) : (
        <div className="grid grid-3">
          {filteredTournaments.map((t) => (
            <TournamentCard key={t.id} t={t} onOpen={() => setSelected(t)} />
          ))}
        </div>
      )}
    </section>
  );
}
