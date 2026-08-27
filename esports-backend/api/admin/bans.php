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
    if (!tableExists($db, 'bans')) {
        jsonResponse(['success' => true, 'data' => [], 'pagination' => ['page' => 1, 'limit' => 20, 'total' => 0, 'total_pages' => 0]]);
    }

    if ($method === 'GET') {
        $pag = getPagination();

        $where = "1=1";
        $params = [];

        if (!empty($_GET['target_type'])) {
            $targetType = sanitize($_GET['target_type']);
            if (in_array($targetType, ['user', 'team'], true)) {
                $where .= " AND b.target_type = ?";
                $params[] = $targetType;
            }
        }

        if (isset($_GET['active']) && $_GET['active'] !== '') {
            $where .= " AND b.is_active = ?";
            $params[] = intval($_GET['active']);
        }

        $countSql = "SELECT COUNT(*) FROM bans b WHERE $where";
        $countStmt = $db->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $sql = "
            SELECT
                b.*,
                u.username AS issued_by_username
            FROM bans b
            LEFT JOIN users u ON b.issued_by = u.id
            WHERE $where
            ORDER BY b.created_at DESC
            LIMIT ? OFFSET ?
        ";
        $stmtParams = array_merge($params, [$pag['limit'], $pag['offset']]);
        $stmt = $db->prepare($sql);
        $stmt->execute($stmtParams);
        $bans = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $bans,
        ]);
    }

    if ($method === 'POST') {
        $data = getJsonInput();
        validateRequired($data, ['target_type', 'target_id', 'reason']);

        $targetType = sanitize($data['target_type']);
        if (!in_array($targetType, ['user', 'team'], true)) {
            jsonResponse(['error' => 'target_type must be user or team'], 400);
        }

        $targetId = intval($data['target_id']);
        $reason = sanitize($data['reason']);
        $permanent = !empty($data['permanent']) ? 1 : 0;
        $durationDays = !empty($data['duration_days']) ? intval($data['duration_days']) : null;
        $expiresAt = null;

        if ($permanent) {
            $durationDays = null;
            $expiresAt = null;
        } elseif ($durationDays !== null && $durationDays > 0) {
            $expiresAt = date('Y-m-d H:i:s', time() + ($durationDays * 86400));
        }

        $stmt = $db->prepare("
            INSERT INTO bans (target_type, target_id, issued_by, reason, duration_days, permanent, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$targetType, $targetId, $admin['id'], $reason, $durationDays, $permanent, $expiresAt]);
        $banId = (int) $db->lastInsertId();

        if ($targetType === 'user') {
            $banReason = $permanent ? 'Permanent ban: ' . $reason : 'Banned for ' . ($durationDays ?? 'unspecified') . ' days: ' . $reason;
            $stmt = $db->prepare("UPDATE users SET is_banned = 1, banned_reason = ?, banned_until = ? WHERE id = ?");
            $stmt->execute([$banReason, $expiresAt, $targetId]);
        } elseif ($targetType === 'team') {
            $frozenReason = $permanent ? 'Permanent freeze: ' . $reason : 'Frozen for ' . ($durationDays ?? 'unspecified') . ' days: ' . $reason;
            $stmt = $db->prepare("UPDATE teams SET is_frozen = 1, frozen_reason = ? WHERE id = ?");
            $stmt->execute([$frozenReason, $targetId]);
        }

        jsonResponse(['success' => true, 'id' => $banId, 'message' => 'Ban created'], 201);
    }

    if ($method === 'DELETE') {
        $id = intval($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(['error' => 'ID is required'], 422);
        }

        $stmt = $db->prepare("SELECT id, target_type, target_id FROM bans WHERE id = ? AND is_active = 1 LIMIT 1");
        $stmt->execute([$id]);
        $ban = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$ban) {
            jsonResponse(['error' => 'Active ban not found'], 404);
        }

        $stmt = $db->prepare("UPDATE bans SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);

        if ($ban['target_type'] === 'user') {
            $stmt = $db->prepare("UPDATE users SET is_banned = 0, banned_reason = NULL, banned_until = NULL WHERE id = ?");
            $stmt->execute([$ban['target_id']]);
        } elseif ($ban['target_type'] === 'team') {
            $stmt = $db->prepare("UPDATE teams SET is_frozen = 0, frozen_reason = NULL WHERE id = ?");
            $stmt->execute([$ban['target_id']]);
        }

        jsonResponse(['success' => true, 'message' => 'Ban deactivated']);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Admin bans error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
