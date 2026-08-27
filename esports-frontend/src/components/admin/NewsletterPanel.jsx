import { useState, useEffect } from "react";
import { Mail, CheckCircle, XCircle } from "lucide-react";
import { newsletterApi } from "../../services/api.js";
import Spinner from "../common/Spinner.jsx";

export default function NewsletterPanel() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    newsletterApi
      .list()
      .then((res) => setSubscribers(res.subscribers || res.data || res || []))
      .catch((err) => setError(err?.error || "Failed to load subscribers"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 className="display-lg" style={{ fontSize: 28, marginBottom: 4 }}>
          NEWSLETTERS
        </h1>
        <p className="eyebrow">MANAGE SUBSCRIBERS</p>
      </div>

      {loading ? (
        <Spinner text="LOADING SUBSCRIBERS..." />
      ) : error ? (
        <div className="error-state">{error}</div>
      ) : !Array.isArray(subscribers) || subscribers.length === 0 ? (
        <div className="empty-state">
          <Mail size={32} style={{ color: "var(--accent)", opacity: 0.4, marginBottom: 8 }} />
          <div>NO SUBSCRIBERS YET</div>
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
                {["EMAIL", "USER", "SUBSCRIBED", "STATUS"].map(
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
              {subscribers.map((s, i) => {
                const isActive =
                  s.active !== false && s.status !== "inactive" && s.is_active !== false;
                return (
                  <tr
                    key={s.id || i}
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
                      {s.email || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", color: "var(--text-dim)" }}>
                      {s.username || s.user_name || s.user || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", color: "var(--text-dim)", whiteSpace: "nowrap" }}>
                      {s.subscribed_at || s.created_at
                        ? new Date(s.subscribed_at || s.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontFamily: "var(--mono)",
                          fontSize: 10,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: isActive ? "var(--accent)" : "var(--text-dim)",
                        }}
                      >
                        {isActive ? (
                          <CheckCircle size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
