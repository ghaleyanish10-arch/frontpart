import { useState, useEffect } from "react";
import { Users, Trophy, Radio, AlertTriangle, TrendingUp, UserPlus } from "lucide-react";
import { useMetrics } from "../../hooks/useAdmin";
import { formatNumber } from "../../utils/constants";

export default function MetricsPanel() {
  const { metrics, loading, refresh } = useMetrics();

  if (loading && !metrics) return <div className="empty-state">Loading metrics...</div>;
  if (!metrics) return <div className="empty-state">Failed to load metrics</div>;

  const cards = [
    { label: "Total Users", value: metrics.users?.total, icon: Users, change: `+${metrics.users?.new_7d} this week`, up: true },
    { label: "Active Tournaments", value: metrics.tournaments?.active, icon: Trophy, change: `${metrics.tournaments?.total} total`, up: true },
    { label: "Live Matches", value: metrics.matches?.live, icon: Radio, change: `${metrics.matches?.total} total played`, up: null },
    { label: "Open Disputes", value: metrics.disputes?.open, icon: AlertTriangle, change: "Need attention", up: metrics.disputes?.open > 0 },
    { label: "Total Teams", value: metrics.teams?.total, icon: TrendingUp, change: "Registered", up: true },
    { label: "Newsletter Subs", value: metrics.newsletter?.subscribers, icon: UserPlus, change: "Active subscribers", up: true },
  ];

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Platform Analytics</h1>
          <p className="panel-subtitle">Real-time overview of Apex Arena</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={refresh}>Refresh</button>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 32 }}>
        {cards.map((c) => (
          <div key={c.label} className="metric-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="metric-label">{c.label}</span>
              <c.icon size={18} style={{ color: "var(--accent)", opacity: 0.6 }} />
            </div>
            <div className="metric-value">{formatNumber(c.value ?? 0)}</div>
            <div className={`metric-change ${c.up ? "up" : c.up === false ? "down" : ""}`}>
              {c.change}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-2">
        <div className="hud-card">
          <h3 className="h3" style={{ marginBottom: 16 }}>Tournaments by Status</h3>
          {Object.entries(metrics.tournaments?.by_status || {}).map(([status, count]) => (
            <div key={status} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <span className={`status-badge ${status}`}>{status.replace(/_/g, " ")}</span>
              <span style={{ fontFamily: "var(--mono)", fontSize: 13, fontWeight: 700 }}>{count}</span>
            </div>
          ))}
        </div>
        <div className="hud-card">
          <h3 className="h3" style={{ marginBottom: 16 }}>Matches by Status</h3>
          {Object.entries(metrics.matches?.by_status || {}).map(([status, count]) => (
            <div key={status} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <span className={`status-badge ${status}`}>{status.replace(/_/g, " ")}</span>
              <span style={{ fontFamily: "var(--mono)", fontSize: 13, fontWeight: 700 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
