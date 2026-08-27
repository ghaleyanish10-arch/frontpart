<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

header('Content-Type: application/json');
$db = getDB();
$method = $_SERVER['REQUEST_METHOD'];

try {
    $user = requireAuth();
    $uid = $user['user_id'];

    if ($method === 'GET') {
        $stmt = $db->prepare("SELECT id, username, email, role, avatar, created_at FROM users WHERE id = ? LIMIT 1");
        $stmt->execute([$uid]);
        $p = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$p) jsonResponse(['success' => false, 'message' => 'Not found'], 404);

        $p['id'] = (int)$p['id'];
        jsonResponse(['success' => true, 'data' => $p]);
    }

    if ($method === 'PUT') {
        $data = getJsonInput();
        $username = trim($data['username'] ?? '');
        $email = trim($data['email'] ?? '');

        if ($username === '' || $email === '') {
            jsonResponse(['success' => false, 'message' => 'Username and email required'], 422);
        }

        if (strlen($username) < 3 || strlen($username) > 30) {
            jsonResponse(['success' => false, 'message' => 'Username must be 3-30 characters'], 422);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['success' => false, 'message' => 'Invalid email'], 422);
        }

        $check = $db->prepare("SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1");
        $check->execute([$email, $uid]);
        if ($check->fetch()) {
            jsonResponse(['success' => false, 'message' => 'Email already in use'], 409);
        }

        $stmt = $db->prepare("UPDATE users SET username = ?, email = ? WHERE id = ?");
        $stmt->execute([$username, $email, $uid]);

        jsonResponse(['success' => true, 'message' => 'Profile updated']);
    }

    jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);

} catch (PDOException $e) {
    error_log('Profile error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Database error'], 500);
}
