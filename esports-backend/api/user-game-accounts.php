<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

try {
    if ($method === 'GET') {
        $user = requireAuth();

        $stmt = $db->prepare("
            SELECT id, platform, platform_id, display_name, is_verified, verified_at, created_at
            FROM user_game_accounts
            WHERE user_id = ?
            ORDER BY created_at DESC
        ");
        $stmt->execute([$user['user_id']]);
        $accounts = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse(['success' => true, 'data' => $accounts]);
    }

    if ($method === 'POST') {
        $user = requireAuth();

        $data = getJsonInput();
        validateRequired($data, ['platform', 'platform_id']);

        $platform = sanitize($data['platform']);
        $allowedPlatforms = ['steam', 'riot', 'epic', 'xbox', 'psn', 'discord', 'battlenet'];
        if (!in_array($platform, $allowedPlatforms, true)) {
            jsonResponse(['error' => 'Invalid platform'], 400);
        }

        $platformId = sanitize($data['platform_id']);
        $displayName = sanitize($data['display_name'] ?? '');

        if (strlen($platformId) > 200) {
            jsonResponse(['error' => 'platform_id too long (max 200 chars)'], 400);
        }

        $stmt = $db->prepare("SELECT id FROM user_game_accounts WHERE user_id = ? AND platform = ? LIMIT 1");
        $stmt->execute([$user['user_id'], $platform]);
        if ($stmt->fetch()) {
            jsonResponse(['error' => 'Account already linked for this platform. Remove the existing one first.'], 409);
        }

        $stmt = $db->prepare("
            INSERT INTO user_game_accounts (user_id, platform, platform_id, display_name)
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([$user['user_id'], $platform, $platformId, $displayName]);

        jsonResponse([
            'success' => true,
            'id' => (int) $db->lastInsertId(),
            'message' => 'Game account linked',
        ], 201);
    }

    if ($method === 'DELETE') {
        $user = requireAuth();

        $id = intval($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(['error' => 'ID is required'], 422);
        }

        $stmt = $db->prepare("DELETE FROM user_game_accounts WHERE id = ? AND user_id = ?");
        $stmt->execute([$id, $user['user_id']]);

        if ($stmt->rowCount() === 0) {
            jsonResponse(['error' => 'Account not found'], 404);
        }

        jsonResponse(['success' => true, 'message' => 'Game account removed']);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('User game accounts error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
