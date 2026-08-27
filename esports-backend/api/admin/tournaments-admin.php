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
    if ($method === 'GET') {
        $pag = getPagination();

        $where = "1=1";
        $params = [];

        if (!empty($_GET['q'])) {
            $q = '%' . sanitize($_GET['q']) . '%';
            $where .= " AND (t.title LIKE ? OR t.slug LIKE ?)";
            $params[] = $q;
            $params[] = $q;
        }

        if (!empty($_GET['status'])) {
            $allowedStatuses = ['upcoming', 'ongoing', 'completed', 'archived'];
            $status = sanitize($_GET['status']);
            if (in_array($status, $allowedStatuses, true)) {
                $where .= " AND t.status = ?";
                $params[] = $status;
            }
        }

        $countSql = "SELECT COUNT(*) FROM tournaments t WHERE $where";
        $countStmt = $db->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $sql = "
            SELECT t.*, g.name AS game_name, g.slug AS game_slug
            FROM tournaments t
            LEFT JOIN games g ON t.game_id = g.id
            WHERE $where
            ORDER BY t.created_at DESC
            LIMIT ? OFFSET ?
        ";
        $stmtParams = array_merge($params, [$pag['limit'], $pag['offset']]);
        $stmt = $db->prepare($sql);
        $stmt->execute($stmtParams);
        $tournaments = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($tournaments as &$t) {
            if (is_string($t['map_pool'])) {
                $t['map_pool'] = json_decode($t['map_pool'], true);
            }
        }

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $tournaments,
        ]);
    }

    if ($method === 'POST') {
        $data = getJsonInput();
        validateRequired($data, ['title', 'game_id', 'start_date', 'prize_pool']);

        if (strlen(sanitize($data['title'])) > 200) {
            jsonResponse(['error' => 'Title too long (max 200 chars)'], 400);
        }

        $maxTeams = intval($data['max_teams'] ?? 16);
        if ($maxTeams < 2 || $maxTeams > 256) {
            jsonResponse(['error' => 'max_teams must be 2-256'], 400);
        }

        $minTeams = intval($data['min_teams'] ?? 4);

        $slug = sanitize($data['slug'] ?? strtolower(str_replace(' ', '-', $data['title'])));
        $slug = preg_replace('/[^a-z0-9-]/', '', $slug);

        $format = sanitize($data['format'] ?? 'single_elim');
        $allowedFormats = ['single_elim', 'double_elim', 'round_robin', 'swiss'];
        if (!in_array($format, $allowedFormats, true)) {
            jsonResponse(['error' => 'Invalid format'], 400);
        }

        $mapPool = null;
        if (!empty($data['map_pool'])) {
            $mapPool = is_string($data['map_pool']) ? $data['map_pool'] : json_encode($data['map_pool']);
        }

        $registrationDeadline = !empty($data['registration_deadline']) ? sanitize($data['registration_deadline']) : null;
        $rules = sanitize($data['rules'] ?? '');

        $stmt = $db->prepare("
            INSERT INTO tournaments
            (title, slug, game_id, description, format, prize_pool, max_teams, min_teams,
             start_date, end_date, registration_deadline, map_pool, rules, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            sanitize($data['title']),
            $slug,
            intval($data['game_id']),
            sanitize($data['description'] ?? ''),
            $format,
            sanitize($data['prize_pool']),
            $maxTeams,
            $minTeams,
            sanitize($data['start_date']),
            !empty($data['end_date']) ? sanitize($data['end_date']) : null,
            $registrationDeadline,
            $mapPool,
            $rules,
            $admin['id'],
        ]);

        jsonResponse(['success' => true, 'id' => (int) $db->lastInsertId()], 201);
    }

    if ($method === 'PUT') {
        $data = getJsonInput();
        if (empty($data['id'])) {
            jsonResponse(['error' => 'ID required'], 422);
        }

        $tournamentId = intval($data['id']);

        $stmt = $db->prepare("SELECT id FROM tournaments WHERE id = ? LIMIT 1");
        $stmt->execute([$tournamentId]);
        if (!$stmt->fetch()) {
            jsonResponse(['error' => 'Tournament not found'], 404);
        }

        $fields = [];
        $values = [];
        $allowed = ['title', 'description', 'prize_pool', 'max_teams', 'min_teams', 'status',
                     'registration_open', 'format', 'map_pool', 'registration_deadline', 'rules',
                     'start_date', 'end_date'];

        foreach ($allowed as $field) {
            if (isset($data[$field])) {
                if ($field === 'format') {
                    $allowedFormats = ['single_elim', 'double_elim', 'round_robin', 'swiss'];
                    $val = sanitize($data[$field]);
                    if (!in_array($val, $allowedFormats, true)) {
                        jsonResponse(['error' => 'Invalid format'], 400);
                    }
                    $fields[] = "$field = ?";
                    $values[] = $val;
                } elseif ($field === 'status') {
                    $allowedStatuses = ['upcoming', 'ongoing', 'completed', 'archived'];
                    $val = sanitize($data[$field]);
                    if (!in_array($val, $allowedStatuses, true)) {
                        jsonResponse(['error' => 'Invalid status'], 400);
                    }
                    $fields[] = "$field = ?";
                    $values[] = $val;
                } elseif ($field === 'map_pool') {
                    $fields[] = "$field = ?";
                    $values[] = is_string($data[$field]) ? $data[$field] : json_encode($data[$field]);
                } elseif ($field === 'max_teams' || $field === 'min_teams') {
                    $fields[] = "$field = ?";
                    $values[] = intval($data[$field]);
                } else {
                    $fields[] = "$field = ?";
                    $values[] = is_int($data[$field]) ? $data[$field] : sanitize($data[$field]);
                }
            }
        }

        if (empty($fields)) {
            jsonResponse(['error' => 'No fields to update'], 400);
        }

        $values[] = $tournamentId;
        $sql = "UPDATE tournaments SET " . implode(', ', $fields) . " WHERE id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute($values);

        jsonResponse(['success' => true, 'message' => 'Updated']);
    }

    if ($method === 'DELETE') {
        $id = intval($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(['error' => 'ID is required'], 422);
        }

        $stmt = $db->prepare("UPDATE tournaments SET status = 'archived' WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            jsonResponse(['error' => 'Tournament not found'], 404);
        }

        jsonResponse(['success' => true, 'message' => 'Tournament archived']);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Admin tournaments error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
