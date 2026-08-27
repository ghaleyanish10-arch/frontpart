<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

try {
    if (!tableExists($db, 'newsletter_subscribers')) {
        jsonResponse(['error' => 'Newsletter feature requires database migration. Run migrate.sql.'], 503);
    }

    if ($method === 'POST') {
        checkRateLimit('newsletter_' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 3, 300);

        $data = getJsonInput();
        validateRequired($data, ['email']);

        $email = sanitize($data['email']);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['error' => 'Invalid email'], 400);
        }

        $stmt = $db->prepare("SELECT id, is_active FROM newsletter_subscribers WHERE email = ? LIMIT 1");
        $stmt->execute([$email]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($existing) {
            if ($existing['is_active']) {
                jsonResponse(['success' => true, 'message' => 'Email already subscribed']);
            } else {
                $stmt = $db->prepare("UPDATE newsletter_subscribers SET is_active = 1 WHERE id = ?");
                $stmt->execute([$existing['id']]);
                jsonResponse(['success' => true, 'message' => 'Subscription reactivated']);
            }
        }

        $userId = null;
        if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
            $payload = verifyToken();
            if ($payload) {
                $userId = $payload['user_id'];
            }
        }

        $stmt = $db->prepare("INSERT INTO newsletter_subscribers (email, user_id) VALUES (?, ?)");
        $stmt->execute([$email, $userId]);

        jsonResponse(['success' => true, 'message' => 'Subscribed successfully'], 201);
    }

    if ($method === 'GET') {
        $admin = requireAdmin($db);

        $pag = getPagination();

        $countStmt = $db->query("SELECT COUNT(*) FROM newsletter_subscribers WHERE is_active = 1");
        $total = (int) $countStmt->fetchColumn();

        $stmt = $db->prepare("
            SELECT ns.id, ns.email, ns.is_active, ns.created_at, u.username
            FROM newsletter_subscribers ns
            LEFT JOIN users u ON ns.user_id = u.id
            ORDER BY ns.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute([$pag['limit'], $pag['offset']]);
        $subscribers = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $subscribers,
        ]);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Newsletter error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
