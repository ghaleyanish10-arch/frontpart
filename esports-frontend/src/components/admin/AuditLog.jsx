import { useState, useEffect } from "react";
import { useAdminApi } from "../../hooks/useAdmin";
import { formatDateTime } from "../../utils/constants";

export default function AuditLog() {
  const { data, loading, fetchAdmin } = useAdminApi();
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchAdmin(`audit-log?page=${page}`).catch(() => {});
  }, [page]);

  const logs = data?.data || [];
  const totalPages = data?.pages || 1;

  const actionColors = {
    ban_user: "var(--red)",
    unban_user: "var(--green)",
    create_tournament: "var(--accent)",
    delete_tournament: "var(--red)",
    force_win: "var(--orange)",
    resolve_dispute: "var(--cyan)",
    freeze_team: "var(--orange)",
    set_role: "var(--purple)",
    verify_user: "var(--green)",
  };

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Audit Log</h1>
          <p className="panel-subtitle">Track all administrative actions</p>
        </div>
      </div>

      <div className="hud-card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Admin</th>
              <th>Action</th>
              <th>Target</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="cell-mono" style={{ fontSize: 11, whiteSpace: "nowrap" }}>{formatDateTime(log.created_at)}</td>
                <td style={{ fontWeight: 600, fontSize: 13 }}>{log.admin_username}</td>
                <td>
                  <span className="cell-mono" style={{ fontSize: 11, color: actionColors[log.action] || "var(--text-3)" }}>
                    {log.action?.replace(/_/g, " ").toUpperCase()}
                  </span>
                </td>
                <td className="cell-mono" style={{ fontSize: 11 }}>{log.target_type ? `${log.target_type}: ${log.target_id?.slice(0, 8)}...` : "—"}</td>
                <td className="cell-mono" style={{ fontSize: 11, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {log.details ? JSON.stringify(log.details) : "—"}
                </td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={5} className="empty-state">No audit logs found</td></tr>}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16 }}>
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span className="eyebrow" style={{ lineHeight: "32px" }}>Page {page} / {totalPages}</span>
          <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
