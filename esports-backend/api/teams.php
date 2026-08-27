<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

header('Content-Type: application/json');
$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

try {

    if ($method === 'GET') {
        $id = $_GET['id'] ?? null;
        $gameId = $_GET['game_id'] ?? null;

        if ($id) {
            $stmt = $db->prepare("
                SELECT t.*, g.name AS game_name
                FROM teams t
                LEFT JOIN games g ON g.id = t.game_id
                WHERE t.id = ? AND t.is_active = 1
                LIMIT 1
            ");
            $stmt->execute([intval($id)]);
            $team = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$team) jsonResponse(['success' => false, 'message' => 'Not found'], 404);

            jsonResponse(['success' => true, 'data' => $team]);
        }

        $pag = getPagination();

        $countSql = "SELECT COUNT(*) FROM teams t WHERE t.is_active = 1";
        $countParams = [];
        if ($gameId) {
            $countSql .= " AND t.game_id = ?";
            $countParams[] = intval($gameId);
        }
        $countStmt = $db->prepare($countSql);
        $countStmt->execute($countParams);
        $total = $countStmt->fetchColumn();

        $sql = "
            SELECT t.*, g.name AS game_name
            FROM teams t
            LEFT JOIN games g ON g.id = t.game_id
            WHERE t.is_active = 1
        ";
        $params = [];

        if ($gameId) {
            $sql .= " AND t.game_id = ?";
            $params[] = intval($gameId);
        }

        $sql .= " ORDER BY t.name ASC LIMIT ? OFFSET ?";
        $params[] = $pag['limit'];
        $params[] = $pag['offset'];

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $teams = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $teams,
        ]);
    }

    if ($method === 'POST') {
        $admin = requireAdmin($db);
        $data = getJsonInput();

        $name = trim($data['name'] ?? '');
        $slug = trim($data['slug'] ?? '');
        $gameId = $data['game_id'] ?? null;
        $country = trim($data['country'] ?? '');
        $foundedYear = $data['founded_year'] ?? null;
        $description = trim($data['description'] ?? '');

        if ($name === '' || strlen($name) > 100) jsonResponse(['success' => false, 'message' => 'Name required (max 100 chars)'], 422);

        if (!$slug) {
            $slug = strtolower(preg_replace('/[^a-z0-9]+/', '-', $name));
            $slug = trim($slug, '-');
        }

        $check = $db->prepare("SELECT id FROM teams WHERE slug = ? LIMIT 1");
        $check->execute([$slug]);
        if ($check->fetch()) jsonResponse(['success' => false, 'message' => 'Slug already exists'], 409);

        $stmt = $db->prepare("
            INSERT INTO teams (name, slug, game_id, country, founded_year, description, is_active)
            VALUES (?, ?, ?, ?, ?, ?, 1)
        ");
        $stmt->execute([
            $name, $slug, $gameId ?: null, $country ?: null,
            $foundedYear ?: null, $description ?: null
        ]);

        jsonResponse(['success' => true, 'team_id' => (int)$db->lastInsertId()], 201);
    }

    if ($method === 'PUT') {
        $admin = requireAdmin($db);
        $id = $_GET['id'] ?? null;
        if (!$id) jsonResponse(['success' => false, 'message' => 'ID required'], 422);

        $data = getJsonInput();
        $name = trim($data['name'] ?? '');
        $slug = trim($data['slug'] ?? '');
        $gameId = $data['game_id'] ?? null;
        $country = trim($data['country'] ?? '');
        $foundedYear = $data['founded_year'] ?? null;
        $description = trim($data['description'] ?? '');
        $isActive = isset($data['is_active']) ? (int)$data['is_active'] : 1;

        if ($name === '' || strlen($name) > 100) jsonResponse(['success' => false, 'message' => 'Name required (max 100 chars)'], 422);

        $stmt = $db->prepare("
            UPDATE teams
            SET name = ?, slug = ?, game_id = ?, country = ?, founded_year = ?, description = ?, is_active = ?
            WHERE id = ?
        ");
        $stmt->execute([$name, $slug, $gameId ?: null, $country ?: null, $foundedYear ?: null, $description ?: null, $isActive, intval($id)]);

        jsonResponse(['success' => true, 'message' => 'Updated']);
    }

    if ($method === 'DELETE') {
        $admin = requireAdmin($db);
        $id = $_GET['id'] ?? null;
        if (!$id) jsonResponse(['success' => false, 'message' => 'ID required'], 422);

        $stmt = $db->prepare("UPDATE teams SET is_active = 0 WHERE id = ?");
        $stmt->execute([intval($id)]);

        jsonResponse(['success' => true, 'message' => 'Deactivated']);
    }

    jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);

} catch (PDOException $e) {
    error_log('Teams error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Database error'], 500);
}
