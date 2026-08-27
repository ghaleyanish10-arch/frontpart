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
    if (!tableExists($db, 'game_configs')) {
        jsonResponse(['success' => true, 'data' => []]);
    }

    if ($method === 'GET') {
        $sql = "
            SELECT gc.*, g.name AS game_name
            FROM game_configs gc
            LEFT JOIN games g ON gc.game_id = g.id
        ";
        $params = [];

        if (!empty($_GET['game_id'])) {
            $sql .= " WHERE gc.game_id = ?";
            $params[] = intval($_GET['game_id']);
        }

        $sql .= " ORDER BY gc.game_id, gc.config_key";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $configs = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse(['success' => true, 'data' => $configs]);
    }

    if ($method === 'POST') {
        $data = getJsonInput();
        validateRequired($data, ['game_id', 'config_key', 'config_value']);

        $gameId = intval($data['game_id']);
        $configKey = sanitize($data['config_key']);
        $configValue = is_string($data['config_value']) ? $data['config_value'] : json_encode($data['config_value']);
        $description = sanitize($data['description'] ?? '');

        if (strlen($configKey) > 100) {
            jsonResponse(['error' => 'config_key too long (max 100 chars)'], 400);
        }

        $stmt = $db->prepare("SELECT id FROM games WHERE id = ? LIMIT 1");
        $stmt->execute([$gameId]);
        if (!$stmt->fetch()) {
            jsonResponse(['error' => 'Game not found'], 404);
        }

        $existing = $db->prepare("SELECT id FROM game_configs WHERE game_id = ? AND config_key = ? LIMIT 1");
        $existing->execute([$gameId, $configKey]);
        $row = $existing->fetch(PDO::FETCH_ASSOC);

        if ($row) {
            $stmt = $db->prepare("UPDATE game_configs SET config_value = ?, description = ?, updated_by = ? WHERE id = ?");
            $stmt->execute([$configValue, $description, $admin['id'], $row['id']]);
            jsonResponse(['success' => true, 'message' => 'Config updated', 'id' => (int) $row['id']]);
        } else {
            $stmt = $db->prepare("INSERT INTO game_configs (game_id, config_key, config_value, description, updated_by) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$gameId, $configKey, $configValue, $description, $admin['id']]);
            jsonResponse(['success' => true, 'message' => 'Config created', 'id' => (int) $db->lastInsertId()], 201);
        }
    }

    if ($method === 'DELETE') {
        $id = intval($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(['error' => 'ID is required'], 422);
        }

        $stmt = $db->prepare("DELETE FROM game_configs WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            jsonResponse(['error' => 'Config not found'], 404);
        }

        jsonResponse(['success' => true, 'message' => 'Config deleted']);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Admin game-config error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
