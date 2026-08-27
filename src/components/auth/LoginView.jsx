import { useState } from "react";
import { ArrowLeft, Lock, Eye, EyeOff, LogIn, ShieldCheck } from "lucide-react";
import HudCard from "../common/HudCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function LoginView({ nav }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (apiError) setApiError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError("");

    const nextErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) nextErrors.email = "Enter a valid email.";
    if (!form.password) nextErrors.password = "Enter your password.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);

    try {
      const res = await login(form.email.trim(), form.password);
      if (res.user?.role === "admin" || res.user?.role === "super_admin") {
        nav("admin");
      } else {
        nav("home");
      }
    } catch (err) {
      setApiError(err.message || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="section page-head-section">
      <button className="back-link" onClick={() => nav("home")}>
        <ArrowLeft size={14} /> BACK TO HOME
      </button>
      <div className="page-head">
        <h1 className="h2 big">SIGN IN</h1>
        <p className="lede muted">Log in to manage your teams, register for tournaments, or access the admin panel.</p>
      </div>

      <div style={{ maxWidth: 440, margin: "0 auto" }}>
        <HudCard className="form-card">
          <form onSubmit={handleSubmit}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
              <LogIn size={18} style={{ color: "var(--accent)" }} />
              <h3 className="h3">LOG IN</h3>
            </div>

            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="you@example.com"
                autoFocus
              />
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
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </label>

            {apiError && <p className="field-error" style={{ marginBottom: 12 }}>{apiError}</p>}

            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              <Lock size={14} /> {loading ? "SIGNING IN..." : "SIGN IN"}
            </button>

            <p className="fine-print">
              <ShieldCheck size={12} /> Admins are automatically taken to the Control Panel.
            </p>
          </form>
        </HudCard>

        <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "var(--text-4)" }}>
          No account yet?{" "}
          <button className="link-btn" onClick={() => nav("community")}>
            JOIN THE COMMUNITY
          </button>
        </p>
      </div>
    </section>
  );
}