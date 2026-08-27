import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, Gamepad2 } from "lucide-react";
import { useAdminApi } from "../../hooks/useAdmin";

export default function GameConfig() {
  const { data, loading, fetchAdmin } = useAdminApi();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ slug: "", name: "", roster_type: "5v5", region_servers: "global", api_endpoint: "" });
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchAdmin("games").catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      region_servers: form.region_servers.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (editId) {
      await fetchAdmin(`games/${editId}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await fetchAdmin("games", { method: "POST", body: JSON.stringify(payload) });
    }
    setShowCreate(false);
    setEditId(null);
    setForm({ slug: "", name: "", roster_type: "5v5", region_servers: "global", api_endpoint: "" });
    fetchAdmin("games").catch(() => {});
  }

  async function handleDelete(id) {
    if (!confirm("Delete this game?")) return;
    await fetchAdmin(`games/${id}`, { method: "DELETE" });
    fetchAdmin("games").catch(() => {});
  }

  function startEdit(g) {
    setForm({
      slug: g.slug || "", name: g.name || "", roster_type: g.roster_type || "5v5",
      region_servers: Array.isArray(g.region_servers) ? g.region_servers.join(", ") : (g.region_servers || "global"),
      api_endpoint: g.api_endpoint || "",
    });
    setEditId(g.id);
    setShowCreate(true);
  }

  const games = data?.data || [];

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Game Configuration</h1>
          <p className="panel-subtitle">Register games, set roster limits, configure API endpoints</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ slug: "", name: "", roster_type: "5v5", region_servers: "global", api_endpoint: "" }); setEditId(null); setShowCreate(true); }}>
          <Plus size={14} /> Add Game
        </button>
      </div>

      <div className="grid grid-3">
        {games.map((g) => (
          <div key={g.id} className="hud-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: "var(--radius)", background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Gamepad2 size={20} style={{ color: "var(--accent)" }} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontFamily: "var(--heading)" }}>{g.name}</div>
                  <div className="cell-mono" style={{ fontSize: 11, color: "var(--text-4)" }}>{g.slug}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => startEdit(g)}><Edit2 size={14} /></button>
                <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(g.id)} style={{ color: "var(--red)" }}><Trash2 size={14} /></button>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="tag">{g.roster_type}</span>
              {Array.isArray(g.region_servers) && g.region_servers.map((r) => (
                <span key={r} className="tag" style={{ background: "var(--surface-3)", color: "var(--text-3)", borderColor: "var(--border)" }}>{r.toUpperCase()}</span>
              ))}
            </div>
            {g.api_endpoint && (
              <div className="cell-mono" style={{ fontSize: 10, color: "var(--text-4)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                API: {g.api_endpoint}
              </div>
            )}
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h2 className="modal-title">{editId ? "Edit Game" : "Add Game"}</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>X</button>
            </div>
            <form onSubmit={handleSubmit}>
              <label className="field"><span>Slug</span><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required placeholder="e.g. valorant" /></label>
              <label className="field"><span>Display Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. VALORANT" /></label>
              <label className="field"><span>Roster Type</span>
                <select value={form.roster_type} onChange={(e) => setForm({ ...form, roster_type: e.target.value })}>
                  {["1v1", "2v2", "3v3", "5v5"].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
              <label className="field"><span>Region Servers (comma-separated)</span><input value={form.region_servers} onChange={(e) => setForm({ ...form, region_servers: e.target.value })} placeholder="na, eu, asia" /></label>
              <label className="field"><span>Match Tracking API Endpoint</span><input value={form.api_endpoint} onChange={(e) => setForm({ ...form, api_endpoint: e.target.value })} placeholder="https://api.example.com/matches" /></label>
              <div className="btn-row">
                <button className="btn btn-primary" type="submit">{editId ? "Save" : "Create"}</button>
                <button className="btn btn-outline" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
