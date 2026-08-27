import { useState } from "react";
import { ArrowLeft, Check, Mail, Globe2, Lock, Eye, EyeOff, LogIn } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import { PERKS } from "../../data/perks.js";
import { registerUser, subscribeNewsletter } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const REGIONS = ["Europe", "North America", "Asia-Pacific", "South America", "MENA"];

export default function CommunityView({ nav }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", region: "Europe" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterDone, setNewsletterDone] = useState(false);
  const { register, user } = useAuth();

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (apiError) setApiError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError("");

    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Enter your display name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) nextErrors.email = "Enter a valid email.";
    if (!form.password || form.password.length < 6) nextErrors.password = "Min 6 characters.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);

    try {
      await register(form.name.trim(), form.email.trim(), form.password, form.region);
      setSubmitted(true);
    } catch (err) {
      setApiError(err.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleNewsletter(e) {
    e.preventDefault();
    try {
      await subscribeNewsletter(newsletterEmail.trim());
      setNewsletterDone(true);
    } catch (err) {
      setApiError(err.message || "Could not subscribe. Try again.");
    }
  }

  if (user) {
    return (
      <section className="section page-head-section">
        <HudCard className="confirm-card">
          <div className="confirm-icon">
            <Check size={26} />
          </div>
          <h1 className="h2">WELCOME BACK, {user.username.toUpperCase()}</h1>
          <p className="lede muted">
            You're already a member of the arena. Browse tournaments, manage your team, or tune into live broadcasts.
          </p>
          <div className="btn-row center">
            <button className="btn btn-primary" onClick={() => nav("tournaments")}>BROWSE TOURNAMENTS</button>
            <button className="btn btn-outline" onClick={() => nav("profile")}>MY PROFILE</button>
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
          <h1 className="h2">WELCOME TO THE ARENA, {form.name.toUpperCase()}</h1>
          <p className="lede muted">
            A confirmation has been sent to {form.email}. Your {form.region} region roster is ready.
          </p>
          <div className="btn-row center">
            <button className="btn btn-primary" onClick={() => nav("tournaments")}>BROWSE TOURNAMENTS</button>
            <button className="btn btn-outline" onClick={() => nav("home")}>BACK TO HOME</button>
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
        <h1 className="h2 big">JOIN THE COMMUNITY</h1>
        <p className="lede muted">Create a free account to register teams, chat, and go live.</p>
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

          {/* Newsletter subscribe */}
          <HudCard style={{ marginTop: 16 }}>
            <h3 className="h3" style={{ marginBottom: 8 }}>STAY IN THE LOOP</h3>
            <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 12 }}>
              Get tournament schedules, patch notes, and exclusive drops straight to your inbox.
            </p>
            {newsletterDone ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--green)", fontSize: 13 }}>
                <Check size={16} /> Subscribed! See you in the inbox.
              </div>
            ) : (
              <form onSubmit={handleNewsletter} style={{ display: "flex", gap: 8 }}>
                <input
                  className="search-box"
                  style={{ flex: 1 }}
                  type="email"
                  placeholder="you@example.com"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  required
                />
                <button className="btn btn-primary btn-sm" type="submit">SUBSCRIBE</button>
              </form>
            )}
          </HudCard>
        </div>

        <div>
          <HudCard className="form-card" style={{ marginBottom: 16 }}>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
                <LogIn size={18} style={{ color: "var(--accent)" }} />
                <h3 className="h3">CREATE ACCOUNT</h3>
              </div>
              <label className="field">
                <span>Display name</span>
                <input value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="e.g. shadowfrag" />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </label>
              <label className="field">
                <span>Email</span>
                <input type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} placeholder="you@example.com" />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </label>
              <label className="field">
                <span>Password</span>
                <div className="password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    placeholder="••••••••"
                  />
                  <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} tabIndex={-1}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <span className="field-error">{errors.password}</span>}
              </label>
              <label className="field">
                <span>Region</span>
                <select value={form.region} onChange={(e) => updateField("region", e.target.value)}>
                  {REGIONS.map((region) => <option key={region}>{region}</option>)}
                </select>
              </label>

              {apiError && <p className="field-error" style={{ marginBottom: 12 }}>{apiError}</p>}

              <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                <Mail size={14} /> {loading ? "CREATING ACCOUNT..." : "CREATE FREE ACCOUNT"}
              </button>
              <p className="fine-print"><Globe2 size={12} /> Available worldwide, no payment required.</p>
            </form>
          </HudCard>
        </div>
      </div>
    </section>
  );
}