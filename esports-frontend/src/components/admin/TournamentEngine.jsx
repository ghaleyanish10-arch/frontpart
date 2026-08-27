import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, Zap, Search, X } from "lucide-react";
import { useAdminApi } from "../../hooks/useAdmin";
import { TOURNAMENT_FORMATS, TOURNAMENT_STATUSES, formatDate } from "../../utils/constants";

export default function TournamentEngine() {
  const { data, loading, fetchAdmin, setData } = useAdminApi();
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    title: "", game_id: "", description: "", format: "single_elimination",
    region: "global", prize_pool: "", entry_fee: "", max_teams: 16,
    start_date: "", end_date: "", reg_open_at: "", reg_close_at: "",
    map_pool: "", rules: "", is_featured: false,
  });
  const [games, setGames] = useState([]);
  const [editId, setEditId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetchAdmin("tournaments" + (statusFilter ? `?status=${statusFilter}` : "")).catch(() => {});
    fetchGames();
  }, [statusFilter]);

  async function fetchGames() {
    try {
      const res = await fetch("http://192.168.1.103/esports-backend/api/games");
      const json = await res.json();
      setGames(json.data || []);
    } catch {}
  }

  function updateForm(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = { ...form };
    payload.map_pool = form.map_pool.split(",").map((s) => s.trim()).filter(Boolean);
    payload.prize_pool = parseFloat(form.prize_pool) || 0;
    payload.entry_fee = parseFloat(form.entry_fee) || 0;
    payload.max_teams = parseInt(form.max_teams) || 16;

    if (editId) {
      await fetchAdmin(`tournaments/${editId}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await fetchAdmin("tournaments", { method: "POST", body: JSON.stringify(payload) });
    }
    setShowCreate(false);
    setEditId(null);
    resetForm();
    fetchAdmin("tournaments").catch(() => {});
  }

  function resetForm() {
    setForm({ title: "", game_id: "", description: "", format: "single_elimination", region: "global", prize_pool: "", entry_fee: "", max_teams: 16, start_date: "", end_date: "", reg_open_at: "", reg_close_at: "", map_pool: "", rules: "", is_featured: false });
  }

  function startEdit(t) {
    setForm({
      title: t.title || "", game_id: t.game_id || "", description: t.description || "",
      format: t.format || "single_elimination", region: t.region || "global",
      prize_pool: t.prize_pool || "", entry_fee: t.entry_fee || "", max_teams: t.max_teams || 16,
      start_date: t.start_date ? t.start_date.split("T")[0] : "",
      end_date: t.end_date ? t.end_date.split("T")[0] : "",
      reg_open_at: t.reg_open_at ? t.reg_open_at.split("T")[0] : "",
      reg_close_at: t.reg_close_at ? t.reg_close_at.split("T")[0] : "",
      map_pool: Array.isArray(t.map_pool) ? t.map_pool.join(", ") : "",
      rules: t.rules || "", is_featured: t.is_featured || false,
    });
    setEditId(t.id);
    setShowCreate(true);
  }

  async function handleDelete(id) {
    if (!confirm("Delete this tournament?")) return;
    await fetchAdmin(`tournaments/${id}`, { method: "DELETE" });
    fetchAdmin("tournaments").catch(() => {});
  }

  async function handleGenerateBracket(id) {
    if (!confirm("Generate bracket for this tournament?")) return;
    await fetchAdmin(`tournaments/${id}/generate-bracket`, { method: "POST", body: JSON.stringify({ stage_name: "Main Bracket" }) });
    alert("Bracket generated!");
  }

  const tournaments = data?.data || [];

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Tournament Engine</h1>
          <p className="panel-subtitle">Create, schedule, and manage tournaments</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditId(null); setShowCreate(true); }}>
          <Plus size={14} /> Create Tournament
        </button>
      </div>

      <div className="toolbar">
        <div className="filter-row">
          {["", ...TOURNAMENT_STATUSES].map((s) => (
            <button key={s} className={`chip ${statusFilter === s ? "chip-active" : ""}`} onClick={() => setStatusFilter(s)}>
              {s ? s.replace(/_/g, " ") : "ALL"}
            </button>
          ))}
        </div>
      </div>

      <div className="hud-card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Tournament</th>
              <th>Format</th>
              <th>Teams</th>
              <th>Status</th>
              <th>Start Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tournaments.map((t) => (
              <tr key={t.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{t.title}</div>
                  <div style={{ fontSize: 11, color: "var(--text-4)" }}>{t.game_name}</div>
                </td>
                <td className="cell-mono">{t.format?.replace(/_/g, " ")}</td>
                <td className="cell-mono">{t.current_teams}/{t.max_teams}</td>
                <td><span className={`status-badge ${t.status}`}>{t.status?.replace(/_/g, " ")}</span></td>
                <td className="cell-mono">{formatDate(t.start_date)}</td>
                <td className="cell-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => startEdit(t)} title="Edit"><Edit2 size={14} /></button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleGenerateBracket(t.id)} title="Generate Bracket"><Zap size={14} /></button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(t.id)} title="Delete" style={{ color: "var(--red)" }}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
            {tournaments.length === 0 && (
              <tr><td colSpan={6} className="empty-state">No tournaments found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editId ? "Edit Tournament" : "Create Tournament"}</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <label className="field"><span>Title</span><input value={form.title} onChange={(e) => updateForm("title", e.target.value)} required /></label>
              <label className="field"><span>Game</span>
                <select value={form.game_id} onChange={(e) => updateForm("game_id", e.target.value)} required>
                  <option value="">Select game...</option>
                  {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </label>
              <label className="field"><span>Description</span><textarea value={form.description} onChange={(e) => updateForm("description", e.target.value)} rows={3} style={{ resize: "vertical" }} /></label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label className="field"><span>Format</span>
                  <select value={form.format} onChange={(e) => updateForm("format", e.target.value)}>
                    {TOURNAMENT_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="field"><span>Region</span><input value={form.region} onChange={(e) => updateForm("region", e.target.value)} /></label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <label className="field"><span>Prize Pool</span><input type="number" value={form.prize_pool} onChange={(e) => updateForm("prize_pool", e.target.value)} /></label>
                <label className="field"><span>Entry Fee</span><input type="number" value={form.entry_fee} onChange={(e) => updateForm("entry_fee", e.target.value)} /></label>
                <label className="field"><span>Max Teams</span><input type="number" value={form.max_teams} onChange={(e) => updateForm("max_teams", e.target.value)} /></label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label className="field"><span>Start Date</span><input type="date" value={form.start_date} onChange={(e) => updateForm("start_date", e.target.value)} /></label>
                <label className="field"><span>End Date</span><input type="date" value={form.end_date} onChange={(e) => updateForm("end_date", e.target.value)} /></label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label className="field"><span>Reg Opens</span><input type="date" value={form.reg_open_at} onChange={(e) => updateForm("reg_open_at", e.target.value)} /></label>
                <label className="field"><span>Reg Closes</span><input type="date" value={form.reg_close_at} onChange={(e) => updateForm("reg_close_at", e.target.value)} /></label>
              </div>
              <label className="field"><span>Map Pool (comma-separated)</span><input value={form.map_pool} onChange={(e) => updateForm("map_pool", e.target.value)} placeholder="Ascent, Mirage, Inferno..." /></label>
              <label className="field"><span>Rules</span><textarea value={form.rules} onChange={(e) => updateForm("rules", e.target.value)} rows={3} style={{ resize: "vertical" }} /></label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontSize: 13, color: "var(--text-3)" }}>
                <input type="checkbox" checked={form.is_featured} onChange={(e) => updateForm("is_featured", e.target.checked)} style={{ accentColor: "var(--accent)" }} />
                Featured Tournament
              </label>
              <div className="btn-row">
                <button className="btn btn-primary" type="submit">{editId ? "Save Changes" : "Create Tournament"}</button>
                <button className="btn btn-outline" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
