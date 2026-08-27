import { useState } from "react";
import { ArrowLeft, Check, LogIn, UserPlus } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import { PERKS } from "../../data/perks.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function CommunityView({ nav }) {
  const { user, login, register, logout } = useAuth();
  const [mode, setMode] = useState("signup");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError("");
    const nextErrors = {};

    if (mode === "signup") {
      if (!form.username.trim() || form.username.trim().length < 3)
        nextErrors.username = "Username must be at least 3 characters.";
      if (!/^\S+@\S+\.\S+$/.test(form.email)) nextErrors.email = "Enter a valid email.";
      if (!form.password || form.password.length < 6)
        nextErrors.password = "Password must be at least 6 characters.";
    } else {
      if (!/^\S+@\S+\.\S+$/.test(form.email)) nextErrors.email = "Enter a valid email.";
      if (!form.password) nextErrors.password = "Password is required.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      if (mode === "signup") {
        await register(form.username, form.email, form.password);
      } else {
        await login(form.email, form.password);
      }
      setSubmitted(true);
    } catch (err) {
      setApiError(err.error || err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  if (user && !submitted) {
    return (
      <section className="section page-head-section">
        <button className="back-link" onClick={() => nav("home")}>
          <ArrowLeft size={14} /> BACK TO HOME
        </button>
        <HudCard className="confirm-card">
          <div className="confirm-icon">
            <Check size={26} />
          </div>
          <h1 className="h2">WELCOME, {user.username.toUpperCase()}</h1>
          <p className="lede muted">
            You are logged in as {user.email}. Browse tournaments and register your teams.
          </p>
          <div className="btn-row center">
            <button className="btn btn-primary" onClick={() => nav("tournaments")}>
              BROWSE TOURNAMENTS
            </button>
            <button className="btn btn-outline" onClick={logout}>
              LOG OUT
            </button>
          </div>
        </HudCard>
      </section>
    );
  }

  if (submitted) {
    return (
      <section className="section page-head-section">
        <HudCard className="confirm-card">
          <div className="confirm-icon">
            <Check size={26} />
          </div>
          <h1 className="h2">
            WELCOME TO THE ARENA{form.username ? `, ${form.username.toUpperCase()}` : ""}
          </h1>
          <p className="lede muted">
            {mode === "signup"
              ? "Your account has been created. Browse tournaments and register your teams."
              : "You are now logged in. Browse tournaments and register your teams."}
          </p>
          <div className="btn-row center">
            <button className="btn btn-primary" onClick={() => nav("tournaments")}>
              BROWSE TOURNAMENTS
            </button>
            <button className="btn btn-outline" onClick={() => nav("home")}>
              BACK TO HOME
            </button>
          </div>
        </HudCard>
      </section>
    );
  }

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>
      <div className="page-head">
        <h1 className="display-lg">
          {mode === "signup" ? "JOIN THE COMMUNITY" : "WELCOME BACK"}
        </h1>
        <p className="lede muted">
          {mode === "signup"
            ? "Create a free account to register teams, chat, and go live."
            : "Log in to your existing account."}
        </p>
      </div>

      <div className="community-layout">
        <div className="perks-col">
          <div className="stats-row">
            <div className="stat-block">
              <span className="accent-text big-num">12,400</span>
              <span className="eyebrow">MEMBERS</span>
            </div>
            <div className="stat-block">
              <span className="accent-text big-num">340</span>
              <span className="eyebrow">TEAMS</span>
            </div>
            <div className="stat-block">
              <span className="accent-text big-num">58</span>
              <span className="eyebrow">COUNTRIES</span>
            </div>
          </div>
          <div className="perks-grid">
            {PERKS.map((perk) => (
              <HudCard key={perk.title} className="perk-card">
                <perk.icon size={18} />
                <h3>{perk.title}</h3>
                <p className="muted">{perk.body}</p>
              </HudCard>
            ))}
          </div>
        </div>

        <HudCard className="form-card">
          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <label className="field">
                <span>Username</span>
                <input
                  value={form.username}
                  onChange={(e) => updateField("username", e.target.value)}
                  placeholder="e.g. shadowfrag"
                />
                {errors.username && <span className="field-error">{errors.username}</span>}
              </label>
            )}
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="you@example.com"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder={mode === "signup" ? "Min 6 characters" : "Your password"}
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </label>
            {apiError && <p className="field-error community-api-error">{apiError}</p>}
            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading
                ? "PLEASE WAIT…"
                : mode === "signup"
                  ? <><UserPlus size={14} /> CREATE FREE ACCOUNT</>
                  : <><LogIn size={14} /> LOG IN</>}
            </button>
            <p className="fine-print community-toggle" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setErrors({}); setApiError(""); }}>
              {mode === "signup"
                ? "Already have an account? Log in"
                : "Don't have an account? Sign up"}
            </p>
          </form>
        </HudCard>
      </div>
    </section>
  );
}
