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
    $hasBannedCol = true;
    try { $db->query("SELECT is_banned FROM users LIMIT 0"); } catch (PDOException $e) { $hasBannedCol = false; }

    if ($method === 'GET') {
        $pag = getPagination();

        $where = "1=1";
        $params = [];

        if (!empty($_GET['q'])) {
            $q = '%' . sanitize($_GET['q']) . '%';
            $where .= " AND (username LIKE ? OR email LIKE ?)";
            $params[] = $q;
            $params[] = $q;
        }

        if (!empty($_GET['role'])) {
            $allowedRoles = ['player', 'captain', 'admin'];
            $role = sanitize($_GET['role']);
            if (in_array($role, $allowedRoles, true)) {
                $where .= " AND role = ?";
                $params[] = $role;
            }
        }

        if ($hasBannedCol && isset($_GET['banned']) && $_GET['banned'] !== '') {
            $where .= " AND is_banned = ?";
            $params[] = intval($_GET['banned']);
        }

        $countStmt = $db->prepare("SELECT COUNT(*) FROM users WHERE $where");
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $extraCols = '';
        if ($hasBannedCol) $extraCols .= ', is_banned, banned_reason, banned_until';

        $hasLastLogin = true;
        try { $db->query("SELECT last_login_at FROM users LIMIT 0"); } catch (PDOException $e) { $hasLastLogin = false; }
        if ($hasLastLogin) $extraCols .= ', last_login_at';

        $sql = "SELECT id, username, email, role, created_at{$extraCols}
                FROM users WHERE $where
                ORDER BY created_at DESC
                LIMIT ? OFFSET ?";
        $stmtParams = array_merge($params, [$pag['limit'], $pag['offset']]);
        $stmt = $db->prepare($sql);
        $stmt->execute($stmtParams);
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $users,
        ]);
    }

    if ($method === 'PUT') {
        $data = getJsonInput();
        if (empty($data['id'])) {
            jsonResponse(['error' => 'ID is required'], 422);
        }

        $userId = intval($data['id']);

        $stmt = $db->prepare("SELECT id, role FROM users WHERE id = ? LIMIT 1");
        $stmt->execute([$userId]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$user) {
            jsonResponse(['error' => 'User not found'], 404);
        }

        if (!empty($data['role'])) {
            $allowedRoles = ['player', 'captain', 'admin'];
            $role = sanitize($data['role']);
            if (!in_array($role, $allowedRoles, true)) {
                jsonResponse(['error' => 'Invalid role'], 400);
            }

            $stmt = $db->prepare("UPDATE users SET role = ? WHERE id = ?");
            $stmt->execute([$role, $userId]);

            jsonResponse(['success' => true, 'message' => 'Role updated']);
        }

        if (!empty($data['ban'])) {
            if (!$hasBannedCol) {
                jsonResponse(['error' => 'Ban feature requires database migration. Run migrate.sql.'], 503);
            }
            $reason = sanitize($data['reason'] ?? 'No reason provided');
            $durationDays = !empty($data['duration_days']) ? intval($data['duration_days']) : null;
            $bannedUntil = null;

            if ($durationDays !== null && $durationDays > 0) {
                $bannedUntil = date('Y-m-d H:i:s', time() + ($durationDays * 86400));
            }

            $stmt = $db->prepare("UPDATE users SET is_banned = 1, banned_reason = ?, banned_until = ? WHERE id = ?");
            $stmt->execute([$reason, $bannedUntil, $userId]);

            jsonResponse(['success' => true, 'message' => 'User banned']);
        }

        if (!empty($data['unban'])) {
            if (!$hasBannedCol) {
                jsonResponse(['error' => 'Unban feature requires database migration. Run migrate.sql.'], 503);
            }
            $stmt = $db->prepare("UPDATE users SET is_banned = 0, banned_reason = NULL, banned_until = NULL WHERE id = ?");
            $stmt->execute([$userId]);

            jsonResponse(['success' => true, 'message' => 'User unbanned']);
        }

        jsonResponse(['error' => 'No valid action provided'], 400);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Admin users error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
