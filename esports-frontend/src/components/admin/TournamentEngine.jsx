import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Trophy,
} from "lucide-react";
import { adminTournamentsApi, gamesApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

const STATUS_FILTERS = ["ALL", "UPCOMING", "ONGOING", "COMPLETED", "ARCHIVED"];

const FORMATS = [
  "Single Elimination",
  "Double Elimination",
  "Round Robin",
  "Swiss",
];

const EMPTY_FORM = {
  title: "",
  game_id: "",
  format: "Single Elimination",
  prize_pool: "",
  max_teams: "",
  min_teams: "",
  start_date: "",
  end_date: "",
  registration_deadline: "",
  description: "",
  rules: "",
  map_pool: "",
};

const inputStyle = {
  background: "var(--surface-2)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)",
  padding: "10px 12px",
  color: "var(--text)",
  fontSize: 13,
  fontFamily: "var(--display)",
  outline: "none",
  width: "100%",
  transition: "border-color 0.12s",
};

const selectStyle = {
  ...inputStyle,
  appearance: "none",
  paddingRight: 30,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237a8070' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 10px center",
};

export default function TournamentEngine() {
  const [tournaments, setTournaments] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchTournaments = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (statusFilter !== "ALL") params.set("status", statusFilter.toLowerCase());
    adminTournamentsApi
      .list(params.toString())
      .then((res) => setTournaments(res.tournaments || res.data || []))
      .catch((err) => setError(err?.error || "Failed to load tournaments"))
      .finally(() => setLoading(false));
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchTournaments();
  }, [fetchTournaments]);

  useEffect(() => {
    gamesApi
      .list()
      .then((res) => setGames(res.games || res.data || []))
      .catch(() => {});
  }, []);

  function openCreate() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
  }

  function openEdit(t) {
    setForm({
      title: t.title || "",
      game_id: t.game_id || "",
      format: t.format || "Single Elimination",
      prize_pool: t.prize_pool || "",
      max_teams: t.max_teams || "",
      min_teams: t.min_teams || "",
      start_date: t.start_date ? t.start_date.split("T")[0] : "",
      end_date: t.end_date ? t.end_date.split("T")[0] : "",
      registration_deadline: t.registration_deadline
        ? t.registration_deadline.split("T")[0]
        : "",
      description: t.description || "",
      rules: t.rules || "",
      map_pool: t.map_pool
        ? typeof t.map_pool === "string"
          ? t.map_pool
          : JSON.stringify(t.map_pool, null, 2)
        : "",
    });
    setEditingId(t.id);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        ...form,
        game_id: form.game_id ? Number(form.game_id) : null,
        prize_pool: form.prize_pool ? Number(form.prize_pool) : 0,
        max_teams: form.max_teams ? Number(form.max_teams) : null,
        min_teams: form.min_teams ? Number(form.min_teams) : null,
      };
      if (payload.map_pool) {
        try {
          payload.map_pool = JSON.parse(payload.map_pool);
        } catch {
          payload.map_pool = payload.map_pool;
        }
      }
      if (editingId) {
        await adminTournamentsApi.update({ id: editingId, ...payload });
      } else {
        await adminTournamentsApi.create(payload);
      }
      closeForm();
      fetchTournaments();
    } catch (err) {
      alert(err?.error || "Failed to save tournament");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this tournament?")) return;
    try {
      await adminTournamentsApi.remove(id);
      fetchTournaments();
    } catch (err) {
      alert(err?.error || "Failed to delete");
    }
  }

  function handleFieldChange(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          TOURNAMENT ENGINE
        </h1>
        <p className="eyebrow">MANAGE ALL TOURNAMENTS</p>
      </div>

      <div className="toolbar">
        <div className="search-box" style={{ minWidth: 280 }}>
          <Search size={15} style={{ color: "var(--text-dim)", flexShrink: 0 }} />
          <input
            placeholder="Search tournaments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div className="filter-row">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                className={`chip ${statusFilter === s ? "chip-active" : ""}`}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={14} /> CREATE TOURNAMENT
          </button>
        </div>
      </div>

      {showForm && (
        <div
          className="hud-card"
          style={{ marginBottom: 24, padding: 28, position: "relative" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <h3 className="h2" style={{ fontSize: 18, margin: 0 }}>
              {editingId ? "EDIT TOURNAMENT" : "NEW TOURNAMENT"}
            </h3>
            <button
              className="btn btn-outline btn-sm"
              onClick={closeForm}
              style={{ padding: "6px 10px" }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="admin-form-grid">
            <label className="field">
              TITLE
              <input
                style={inputStyle}
                value={form.title}
                onChange={(e) => handleFieldChange("title", e.target.value)}
                placeholder="Tournament title"
              />
            </label>
            <label className="field">
              GAME
              <select
                style={selectStyle}
                value={form.game_id}
                onChange={(e) => handleFieldChange("game_id", e.target.value)}
              >
                <option value="">Select game...</option>
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              FORMAT
              <select
                style={selectStyle}
                value={form.format}
                onChange={(e) => handleFieldChange("format", e.target.value)}
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              PRIZE POOL ($)
              <input
                style={inputStyle}
                type="number"
                value={form.prize_pool}
                onChange={(e) => handleFieldChange("prize_pool", e.target.value)}
                placeholder="0"
              />
            </label>
            <label className="field">
              MIN TEAMS
              <input
                style={inputStyle}
                type="number"
                value={form.min_teams}
                onChange={(e) => handleFieldChange("min_teams", e.target.value)}
                placeholder="2"
              />
            </label>
            <label className="field">
              MAX TEAMS
              <input
                style={inputStyle}
                type="number"
                value={form.max_teams}
                onChange={(e) => handleFieldChange("max_teams", e.target.value)}
                placeholder="32"
              />
            </label>
            <label className="field">
              START DATE
              <input
                style={inputStyle}
                type="date"
                value={form.start_date}
                onChange={(e) => handleFieldChange("start_date", e.target.value)}
              />
            </label>
            <label className="field">
              END DATE
              <input
                style={inputStyle}
                type="date"
                value={form.end_date}
                onChange={(e) => handleFieldChange("end_date", e.target.value)}
              />
            </label>
            <label className="field">
              REGISTRATION DEADLINE
              <input
                style={inputStyle}
                type="date"
                value={form.registration_deadline}
                onChange={(e) =>
                  handleFieldChange("registration_deadline", e.target.value)
                }
              />
            </label>
            <label className="field">
              MAP POOL (JSON)
              <textarea
                style={{ ...inputStyle, minHeight: 40, resize: "vertical" }}
                value={form.map_pool}
                onChange={(e) => handleFieldChange("map_pool", e.target.value)}
                placeholder='["Map1", "Map2"]'
              />
            </label>
          </div>
          <label className="field" style={{ marginTop: 4 }}>
            DESCRIPTION
            <textarea
              style={{ ...inputStyle, minHeight: 60, resize: "vertical" }}
              value={form.description}
              onChange={(e) => handleFieldChange("description", e.target.value)}
              placeholder="Tournament description..."
            />
          </label>
          <label className="field" style={{ marginTop: 4 }}>
            RULES
            <textarea
              style={{ ...inputStyle, minHeight: 60, resize: "vertical" }}
              value={form.rules}
              onChange={(e) => handleFieldChange("rules", e.target.value)}
              placeholder="Tournament rules..."
            />
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving || !form.title}
            >
              {saving ? "SAVING..." : editingId ? "UPDATE" : "CREATE"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <Spinner text="LOADING TOURNAMENTS..." />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : tournaments.length === 0 ? (
        <div className="empty-state">
          <Trophy size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
          <div>NO TOURNAMENTS FOUND</div>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontFamily: "var(--mono)",
              fontSize: 12,
            }}
          >
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["TITLE", "GAME", "FORMAT", "STATUS", "TEAMS", "PRIZE", "START", "ACTIONS"].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "12px 14px",
                        color: "var(--text-dim)",
                        letterSpacing: "0.1em",
                        fontWeight: 500,
                        fontSize: 10,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {tournaments.map((t) => (
                <tr
                  key={t.id}
                  style={{
                    borderBottom: "1px solid var(--border)",
                    transition: "background 0.12s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--accent-dim)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <td style={{ padding: "12px 14px", color: "var(--text)" }}>
                    {t.title}
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                    {t.game_name || t.game_id || "—"}
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                    {t.format || "—"}
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <span
                      className="tag"
                      style={{
                        color:
                          t.status === "ongoing"
                            ? "var(--accent)"
                            : t.status === "completed"
                            ? "var(--text-dim)"
                            : "var(--text)",
                      }}
                    >
                      {t.status?.toUpperCase() || "DRAFT"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                    {t.teams_count ?? t.registered_teams ?? 0}/{t.max_teams || "—"}
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                    ${Number(t.prize_pool || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: "12px 14px", color: "var(--text-dim)", whiteSpace: "nowrap" }}>
                    {t.start_date ? new Date(t.start_date).toLocaleDateString() : "—"}
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="btn btn-outline btn-sm"
                        style={{ padding: "5px 8px" }}
                        onClick={() => openEdit(t)}
                        title="Edit"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        style={{ padding: "5px 8px", color: "var(--red)", borderColor: "rgba(255,51,51,0.3)" }}
                        onClick={() => handleDelete(t.id)}
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <style>{`
        @media (max-width: 700px) {
          .admin-form-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
