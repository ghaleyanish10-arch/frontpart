import { useState, useEffect } from "react";
import {
  Gamepad2,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Settings,
  Edit3,
} from "lucide-react";
import { gamesApi, adminGameConfigApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

const GAME_TYPES = ["fps", "moba", "rts", "fighting", "sports", "other"];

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
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237a8070' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 10px center",
};

export default function GameConfig() {
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [configs, setConfigs] = useState([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [loadingConfigs, setLoadingConfigs] = useState(false);
  const [error, setError] = useState(null);

  const [showGameForm, setShowGameForm] = useState(false);
  const [editingGame, setEditingGame] = useState(null);
  const [gameForm, setGameForm] = useState({
    name: "",
    slug: "",
    default_roster_size: "",
    game_type: "fps",
  });

  const [showConfigForm, setShowConfigForm] = useState(false);
  const [editingConfig, setEditingConfig] = useState(null);
  const [configForm, setConfigForm] = useState({
    config_key: "",
    config_value: "",
    description: "",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadGames();
  }, []);

  function loadGames() {
    setLoadingGames(true);
    gamesApi
      .list()
      .then((res) => setGames(res.games || res.data || []))
      .catch((err) => setError(err?.error || "Failed to load games"))
      .finally(() => setLoadingGames(false));
  }

  function selectGame(game) {
    setSelectedGame(game);
    setLoadingConfigs(true);
    adminGameConfigApi
      .list("game_id=" + game.id)
      .then((res) => setConfigs(res.configs || res.data || []))
      .catch((err) => setError(err?.error || "Failed to load configs"))
      .finally(() => setLoadingConfigs(false));
  }

  function openGameCreate() {
    setEditingGame(null);
    setGameForm({ name: "", slug: "", default_roster_size: "", game_type: "fps" });
    setShowGameForm(true);
  }

  function openGameEdit(game) {
    setEditingGame(game);
    setGameForm({
      name: game.name || "",
      slug: game.slug || "",
      default_roster_size: game.default_roster_size || "",
      game_type: game.game_type || "fps",
    });
    setShowGameForm(true);
  }

  async function handleSaveGame() {
    setSaving(true);
    try {
      const payload = {
        ...gameForm,
        default_roster_size: gameForm.default_roster_size
          ? Number(gameForm.default_roster_size)
          : null,
      };
      if (editingGame) {
        await adminGameConfigApi.save({ id: editingGame.id, ...payload, type: "game" });
      } else {
        await adminGameConfigApi.save({ ...payload, type: "game" });
      }
      setShowGameForm(false);
      loadGames();
    } catch (err) {
      alert(err?.error || "Failed to save game");
    } finally {
      setSaving(false);
    }
  }

  function openConfigCreate() {
    setEditingConfig(null);
    setConfigForm({ config_key: "", config_value: "", description: "" });
    setShowConfigForm(true);
  }

  function openConfigEdit(c) {
    setEditingConfig(c);
    setConfigForm({
      config_key: c.config_key || c.key || "",
      config_value: typeof c.config_value === "object" ? JSON.stringify(c.config_value, null, 2) : c.config_value || c.value || "",
      description: c.description || "",
    });
    setShowConfigForm(true);
  }

  async function handleSaveConfig() {
    setSaving(true);
    try {
      const payload = {
        ...configForm,
        game_id: selectedGame.id,
        type: "config",
      };
      if (editingConfig) {
        payload.id = editingConfig.id;
      }
      await adminGameConfigApi.save(payload);
      setShowConfigForm(false);
      selectGame(selectedGame);
    } catch (err) {
      alert(err?.error || "Failed to save config");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteConfig(id) {
    if (!confirm("Delete this config entry?")) return;
    try {
      await adminGameConfigApi.remove(id);
      selectGame(selectedGame);
    } catch (err) {
      alert(err?.error || "Failed to delete config");
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          GAME CONFIG
        </h1>
        <p className="eyebrow">CONFIGURE GAMES AND PARAMETERS</p>
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20, alignItems: "start" }}
        className="game-config-layout"
      >
        {/* Left: Games list */}
        <div className="hud-card" style={{ padding: 0 }}>
          <div
            style={{
              padding: "16px",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span className="eyebrow">GAMES</span>
            <button className="btn btn-primary btn-sm" style={{ padding: "5px 8px" }} onClick={openGameCreate}>
              <Plus size={14} />
            </button>
          </div>
          {loadingGames ? (
            <div style={{ padding: 24 }}>
              <Spinner text="LOADING..." />
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {games.map((g) => (
                <button
                  key={g.id}
                  onClick={() => selectGame(g)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 16px",
                    background: selectedGame?.id === g.id ? "var(--accent-dim)" : "transparent",
                    border: "none",
                    borderBottom: "1px solid var(--border)",
                    color: selectedGame?.id === g.id ? "var(--accent)" : "var(--text-dim)",
                    fontFamily: "var(--mono)",
                    fontSize: 12,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    width: "100%",
                    textAlign: "left",
                    transition: "all 0.12s",
                  }}
                  onMouseEnter={(e) => {
                    if (selectedGame?.id !== g.id) e.currentTarget.style.background = "rgba(0,255,0,0.03)";
                  }}
                  onMouseLeave={(e) => {
                    if (selectedGame?.id !== g.id) e.currentTarget.style.background = "transparent";
                  }}
                >
                  <Gamepad2 size={14} />
                  <span style={{ flex: 1 }}>{g.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openGameEdit(g);
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--text-dim)",
                      padding: 2,
                      cursor: "pointer",
                    }}
                  >
                    <Pencil size={12} />
                  </button>
                </button>
              ))}
              {games.length === 0 && (
                <div className="empty-state" style={{ padding: 24 }}>
                  <div>NO GAMES</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Config editor */}
        <div className="hud-card" style={{ padding: 0 }}>
          {selectedGame ? (
            <>
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid var(--border)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <span className="eyebrow" style={{ color: "var(--accent)" }}>
                    {selectedGame.name}
                  </span>
                  <span className="eyebrow" style={{ marginLeft: 12 }}>
                    {configs.length} CONFIG{configs.length !== 1 ? "S" : ""}
                  </span>
                </div>
                <button className="btn btn-primary btn-sm" onClick={openConfigCreate}>
                  <Plus size={14} /> ADD CONFIG
                </button>
              </div>

              {loadingConfigs ? (
                <div style={{ padding: 24 }}>
                  <Spinner text="LOADING CONFIGS..." />
                </div>
              ) : configs.length === 0 ? (
                <div className="empty-state" style={{ padding: 40 }}>
                  <Settings size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
                  <div>NO CONFIGS FOR THIS GAME</div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {configs.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: "16px 20px",
                        borderBottom: "1px solid var(--border)",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 16,
                        transition: "background 0.12s",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = "var(--accent-dim)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "transparent")
                      }
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontFamily: "var(--mono)",
                            fontSize: 13,
                            color: "var(--accent)",
                            fontWeight: 600,
                            marginBottom: 4,
                            wordBreak: "break-all",
                          }}
                        >
                          {c.config_key || c.key}
                        </div>
                        <div
                          style={{
                            fontFamily: "var(--mono)",
                            fontSize: 11,
                            color: "var(--text-dim)",
                            background: "var(--bg)",
                            padding: "8px 12px",
                            borderRadius: "var(--radius-sm)",
                            border: "1px solid var(--border)",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-all",
                            maxHeight: 100,
                            overflow: "auto",
                          }}
                        >
                          {typeof c.config_value === "object"
                            ? JSON.stringify(c.config_value, null, 2)
                            : c.config_value || c.value || "—"}
                        </div>
                        {c.description && (
                          <div
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: 10,
                              color: "var(--text-dim)",
                              marginTop: 6,
                              letterSpacing: "0.04em",
                            }}
                          >
                            {c.description}
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                        <button
                          className="btn btn-outline btn-sm"
                          style={{ padding: "5px 8px" }}
                          onClick={() => openConfigEdit(c)}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          style={{
                            padding: "5px 8px",
                            color: "var(--red)",
                            borderColor: "rgba(255,51,51,0.3)",
                          }}
                          onClick={() => handleDeleteConfig(c.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="empty-state" style={{ padding: 60 }}>
              <Gamepad2 size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
              <div>SELECT A GAME TO EDIT CONFIG</div>
            </div>
          )}
        </div>
      </div>

      {/* Game form modal */}
      {showGameForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
          onClick={() => setShowGameForm(false)}
        >
          <div
            className="hud-card"
            style={{ width: 420, maxWidth: "90vw", padding: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 className="h2" style={{ fontSize: 16, margin: 0 }}>
                {editingGame ? "EDIT GAME" : "NEW GAME"}
              </h3>
              <button className="btn btn-outline btn-sm" style={{ padding: "4px 8px" }} onClick={() => setShowGameForm(false)}>
                <X size={14} />
              </button>
            </div>
            <label className="field">
              NAME
              <input style={inputStyle} value={gameForm.name} onChange={(e) => setGameForm({ ...gameForm, name: e.target.value })} placeholder="Game name" />
            </label>
            <label className="field">
              SLUG
              <input style={inputStyle} value={gameForm.slug} onChange={(e) => setGameForm({ ...gameForm, slug: e.target.value })} placeholder="game-slug" />
            </label>
            <label className="field">
              DEFAULT ROSTER SIZE
              <input style={inputStyle} type="number" value={gameForm.default_roster_size} onChange={(e) => setGameForm({ ...gameForm, default_roster_size: e.target.value })} placeholder="5" />
            </label>
            <label className="field">
              GAME TYPE
              <select style={selectStyle} value={gameForm.game_type} onChange={(e) => setGameForm({ ...gameForm, game_type: e.target.value })}>
                {GAME_TYPES.map((t) => (
                  <option key={t} value={t}>{t.toUpperCase()}</option>
                ))}
              </select>
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button className="btn btn-primary btn-sm" onClick={handleSaveGame} disabled={saving || !gameForm.name}>
                {saving ? "SAVING..." : "SAVE"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Config form modal */}
      {showConfigForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
          onClick={() => setShowConfigForm(false)}
        >
          <div
            className="hud-card"
            style={{ width: 480, maxWidth: "90vw", padding: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 className="h2" style={{ fontSize: 16, margin: 0 }}>
                {editingConfig ? "EDIT CONFIG" : "NEW CONFIG"}
              </h3>
              <button className="btn btn-outline btn-sm" style={{ padding: "4px 8px" }} onClick={() => setShowConfigForm(false)}>
                <X size={14} />
              </button>
            </div>
            <label className="field">
              CONFIG KEY
              <input style={inputStyle} value={configForm.config_key} onChange={(e) => setConfigForm({ ...configForm, config_key: e.target.value })} placeholder="e.g. max_rounds" />
            </label>
            <label className="field">
              CONFIG VALUE (JSON)
              <textarea
                style={{ ...inputStyle, minHeight: 100, resize: "vertical", fontFamily: "var(--mono)", fontSize: 12 }}
                value={configForm.config_value}
                onChange={(e) => setConfigForm({ ...configForm, config_value: e.target.value })}
                placeholder='e.g. {"value": 30}'
              />
            </label>
            <label className="field">
              DESCRIPTION
              <input style={inputStyle} value={configForm.description} onChange={(e) => setConfigForm({ ...configForm, description: e.target.value })} placeholder="What this config does" />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button className="btn btn-primary btn-sm" onClick={handleSaveConfig} disabled={saving || !configForm.config_key}>
                {saving ? "SAVING..." : "SAVE"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 820px) {
          .game-config-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
