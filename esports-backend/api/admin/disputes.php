<?php
error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);
ini_set('display_errors', '0');
ob_start();

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

$admin = requireAdmin($db);

try {
    if (!tableExists($db, 'disputes') || !tableExists($db, 'dispute_messages')) {
        jsonResponse(['success' => true, 'data' => [], 'pagination' => ['page' => 1, 'limit' => 20, 'total' => 0, 'total_pages' => 0]]);
    }

    if ($method === 'GET') {
        $pag = getPagination();

        $where = "1=1";
        $params = [];

        if (!empty($_GET['status'])) {
            $allowedStatuses = ['open', 'under_review', 'resolved', 'dismissed', 'rematch'];
            $status = sanitize($_GET['status']);
            if (in_array($status, $allowedStatuses, true)) {
                $where .= " AND d.status = ?";
                $params[] = $status;
            }
        }

        if (!empty($_GET['match_id'])) {
            $where .= " AND d.match_id = ?";
            $params[] = intval($_GET['match_id']);
        }

        $countSql = "SELECT COUNT(*) FROM disputes d WHERE $where";
        $countStmt = $db->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $sql = "
            SELECT
                d.*,
                u.username AS reporter_username,
                u.email AS reporter_email,
                m.team1_id, m.team2_id, m.team1_score, m.team2_score,
                m.status AS match_status,
                t1.name AS team1_name,
                t2.name AS team2_name,
                fw.name AS force_winner_name,
                COUNT(dm.id) AS messages_count
            FROM disputes d
            LEFT JOIN users u ON d.reporter_id = u.id
            LEFT JOIN matches m ON d.match_id = m.id
            LEFT JOIN teams t1 ON m.team1_id = t1.id
            LEFT JOIN teams t2 ON m.team2_id = t2.id
            LEFT JOIN teams fw ON d.force_winner_id = fw.id
            LEFT JOIN dispute_messages dm ON dm.dispute_id = d.id
            WHERE $where
            GROUP BY d.id
            ORDER BY d.created_at DESC
            LIMIT ? OFFSET ?
        ";
        $stmtParams = array_merge($params, [$pag['limit'], $pag['offset']]);
        $stmt = $db->prepare($sql);
        $stmt->execute($stmtParams);
        $disputes = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $disputes,
        ]);
    }

    if ($method === 'PUT') {
        $data = getJsonInput();
        if (empty($data['id'])) {
            jsonResponse(['error' => 'ID is required'], 422);
        }

        $disputeId = intval($data['id']);

        $stmt = $db->prepare("SELECT id, status, match_id FROM disputes WHERE id = ? LIMIT 1");
        $stmt->execute([$disputeId]);
        $dispute = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$dispute) {
            jsonResponse(['error' => 'Dispute not found'], 404);
        }

        $newStatus = sanitize($data['status'] ?? '');
        $allowedStatuses = ['resolved', 'dismissed', 'rematch'];
        if (!in_array($newStatus, $allowedStatuses, true)) {
            jsonResponse(['error' => 'Invalid status. Must be: resolved, dismissed, or rematch'], 400);
        }

        $resolution = sanitize($data['resolution'] ?? '');
        $forceWinnerId = !empty($data['force_winner_id']) ? intval($data['force_winner_id']) : null;

        $stmt = $db->prepare("UPDATE disputes SET status = ?, resolution = ?, resolved_by = ?, force_winner_id = ?, resolved_at = NOW() WHERE id = ?");
        $stmt->execute([$newStatus, $resolution, $admin['id'], $forceWinnerId, $disputeId]);

        if ($newStatus === 'resolved' && $forceWinnerId !== null) {
            $stmt = $db->prepare("UPDATE matches SET winner_id = ?, team1_score = CASE WHEN winner_id = team1_id THEN 1 ELSE 0 END, team2_score = CASE WHEN winner_id = team2_id THEN 1 ELSE 0 END, status = 'completed' WHERE id = ?");
            $stmt->execute([$forceWinnerId, $dispute['match_id']]);
        }

        if ($newStatus === 'rematch') {
            $stmt = $db->prepare("UPDATE matches SET status = 'scheduled', winner_id = NULL, team1_score = 0, team2_score = 0 WHERE id = ?");
            $stmt->execute([$dispute['match_id']]);
        }

        jsonResponse(['success' => true, 'message' => 'Dispute ' . $newStatus]);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Admin disputes error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
