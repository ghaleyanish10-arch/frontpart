<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

try {
    if ($method === 'GET') {
        $cols = [];
        foreach (['id','name','slug','icon','is_active','default_roster_size','game_type','region_servers','created_at'] as $c) {
            $stmt = $db->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'games' AND COLUMN_NAME = ?");
            $stmt->execute([DB_NAME, $c]);
            if ($stmt->fetchColumn()) $cols[] = 'g.' . $c;
        }
        if (empty($cols)) $cols = ['g.id','g.name','g.slug','g.icon','g.is_active'];
        $sql = "SELECT " . implode(', ', $cols) . " FROM games g ORDER BY g.name";
        $stmt = $db->query($sql);
        jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
    }

    if ($method === 'POST') {
        $admin = requireAdmin($db);
        $data = getJsonInput();
        validateRequired($data, ['name']);

        $name = sanitize($data['name']);
        $slug = sanitize($data['slug'] ?? strtolower(str_replace(' ', '-', $name)));
        $slug = preg_replace('/[^a-z0-9-]/', '', $slug);

        $check = $db->prepare("SELECT id FROM games WHERE slug = ? LIMIT 1");
        $check->execute([$slug]);
        if ($check->fetch()) {
            jsonResponse(['error' => 'Game with this slug already exists'], 409);
        }

        $stmt = $db->prepare("INSERT INTO games (name, slug) VALUES (?, ?)");
        $stmt->execute([$name, $slug]);

        jsonResponse(['success' => true, 'id' => (int) $db->lastInsertId()], 201);
    }

    if ($method === 'PUT') {
        $admin = requireAdmin($db);
        $id = intval($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(['error' => 'ID required'], 422);
        }

        $data = getJsonInput();
        $fields = [];
        $values = [];
        $allowed = ['name', 'slug', 'icon', 'is_active'];

        foreach ($allowed as $field) {
            if (isset($data[$field])) {
                $fields[] = "$field = ?";
                $values[] = is_int($data[$field]) ? $data[$field] : sanitize($data[$field]);
            }
        }

        if (empty($fields)) {
            jsonResponse(['error' => 'No fields to update'], 400);
        }

        $values[] = $id;
        $sql = "UPDATE games SET " . implode(', ', $fields) . " WHERE id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute($values);

        jsonResponse(['success' => true, 'message' => 'Game updated']);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Games error: ' . $e->getMessage());
    jsonResponse(['error' => 'Failed to fetch games'], 500);
}
