<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

function hasColumn($db, $table, $col) {
    static $cache = [];
    $key = "$table.$col";
    if (!isset($cache[$key])) {
        $stmt = $db->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?");
        $stmt->execute([DB_NAME, $table, $col]);
        $cache[$key] = (bool)$stmt->fetchColumn();
    }
    return $cache[$key];
}

try {
    if ($method === 'GET') {
        $id = $_GET['id'] ?? null;

        if ($id) {
            $extraCols = [];
            if (hasColumn($db, 'tournaments', 'format')) $extraCols[] = 't.format';
            if (hasColumn($db, 'tournaments', 'min_teams')) $extraCols[] = 't.min_teams';
            if (hasColumn($db, 'tournaments', 'registration_deadline')) $extraCols[] = 't.registration_deadline';
            if (hasColumn($db, 'tournaments', 'map_pool')) $extraCols[] = 't.map_pool';
            if (hasColumn($db, 'tournaments', 'rules')) $extraCols[] = 't.rules';

            $baseCols = 't.id, t.title, t.slug, t.game_id, t.description, t.prize_pool, t.max_teams, t.start_date, t.end_date, t.status, t.registration_open, t.created_by, t.created_at';
            $allCols = $baseCols . (count($extraCols) ? ', ' . implode(', ', $extraCols) : '');

            $stmt = $db->prepare("
                SELECT {$allCols}, g.name as game_name, g.slug as game_slug
                FROM tournaments t
                JOIN games g ON t.game_id = g.id
                WHERE t.id = ?
            ");
            $stmt->execute([intval($id)]);
            $tournament = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$tournament) jsonResponse(['error' => 'Not found'], 404);

            if (isset($tournament['map_pool']) && !empty($tournament['map_pool']) && is_string($tournament['map_pool'])) {
                $tournament['map_pool'] = json_decode($tournament['map_pool'], true);
            }

            $stmt2 = $db->prepare("
                SELECT r.*, tm.name as team_name
                FROM registrations r
                LEFT JOIN teams tm ON r.team_id = tm.id
                WHERE r.tournament_id = ?
            ");
            $stmt2->execute([intval($id)]);
            $tournament['registrations'] = $stmt2->fetchAll(PDO::FETCH_ASSOC);

            jsonResponse(['success' => true, 'data' => $tournament]);
        }

        $pag = getPagination();

        $countSql = "SELECT COUNT(*) FROM tournaments t JOIN games g ON t.game_id = g.id WHERE 1=1";
        $countParams = [];

        if (!empty($_GET['game'])) {
            $countSql .= " AND g.slug = ?";
            $countParams[] = sanitize($_GET['game']);
        }
        if (!empty($_GET['status'])) {
            $allowedStatus = ['upcoming', 'ongoing', 'completed', 'archived'];
            $status = sanitize($_GET['status']);
            if (in_array($status, $allowedStatus, true)) {
                $countSql .= " AND t.status = ?";
                $countParams[] = $status;
            }
        }

        $countStmt = $db->prepare($countSql);
        $countStmt->execute($countParams);
        $total = $countStmt->fetchColumn();

        $extraCols = [];
        if (hasColumn($db, 'tournaments', 'format')) $extraCols[] = 't.format';
        if (hasColumn($db, 'tournaments', 'min_teams')) $extraCols[] = 't.min_teams';
        if (hasColumn($db, 'tournaments', 'registration_deadline')) $extraCols[] = 't.registration_deadline';
        if (hasColumn($db, 'tournaments', 'map_pool')) $extraCols[] = 't.map_pool';
        if (hasColumn($db, 'tournaments', 'rules')) $extraCols[] = 't.rules';

        $baseCols = 't.id, t.title, t.slug, t.game_id, t.description, t.prize_pool, t.max_teams, t.start_date, t.end_date, t.status, t.registration_open, t.created_by, t.created_at';
        $allCols = $baseCols . (count($extraCols) ? ', ' . implode(', ', $extraCols) : '');

        $sql = "
            SELECT
                {$allCols},
                g.name as game_name,
                g.slug as game_slug,
                COUNT(r.id) as actual_registered
            FROM tournaments t
            JOIN games g ON t.game_id = g.id
            LEFT JOIN registrations r ON t.id = r.tournament_id AND r.status = 'approved'
            WHERE 1=1
        ";
        $params = [];

        if (!empty($_GET['game'])) {
            $sql .= " AND g.slug = ?";
            $params[] = sanitize($_GET['game']);
        }
        if (!empty($_GET['status'])) {
            $allowedStatus = ['upcoming', 'ongoing', 'completed', 'archived'];
            $status = sanitize($_GET['status']);
            if (in_array($status, $allowedStatus, true)) {
                $sql .= " AND t.status = ?";
                $params[] = $status;
            }
        }

        $sql .= " GROUP BY t.id ORDER BY t.start_date ASC LIMIT ? OFFSET ?";
        $params[] = $pag['limit'];
        $params[] = $pag['offset'];

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $tournaments = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($tournaments as &$t) {
            if (isset($t['map_pool']) && !empty($t['map_pool']) && is_string($t['map_pool'])) {
                $t['map_pool'] = json_decode($t['map_pool'], true);
            }
            $t['spots_left'] = max(0, (int)$t['max_teams'] - ((int)$t['actual_registered'] ?? 0));
            $t['is_full'] = $t['spots_left'] <= 0;
        }

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $tournaments,
        ]);
    }

    if ($method === 'POST') {
        $admin = requireAdmin($db);
        $data = getJsonInput();
        validateRequired($data, ['title', 'game_id', 'start_date', 'prize_pool']);

        if (strlen($data['title']) > 200) {
            jsonResponse(['error' => 'Title too long (max 200 chars)'], 400);
        }

        $maxTeams = intval($data['max_teams'] ?? 16);
        if ($maxTeams < 2 || $maxTeams > 256) {
            jsonResponse(['error' => 'max_teams must be 2-256'], 400);
        }

        $slug = sanitize($data['slug'] ?? strtolower(str_replace(' ', '-', $data['title'])));
        $slug = preg_replace('/[^a-z0-9-]/', '', $slug);

        $extraFields = '';
        $extraValues = [];
        if (hasColumn($db, 'tournaments', 'format')) {
            $format = sanitize($data['format'] ?? 'single_elim');
            $allowedFormats = ['single_elim','double_elim','round_robin','swiss'];
            if (!in_array($format, $allowedFormats, true)) $format = 'single_elim';
            $extraFields .= ', format';
            $extraValues[] = $format;
        }

        $stmt = $db->prepare("
            INSERT INTO tournaments
            (title, slug, game_id, description, prize_pool, max_teams, start_date, end_date, created_by{$extraFields})
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?" . str_repeat(', ?', count($extraValues)) . ")
        ");
        $params = [
            sanitize($data['title']),
            $slug,
            intval($data['game_id']),
            sanitize($data['description'] ?? ''),
            sanitize($data['prize_pool']),
            $maxTeams,
            sanitize($data['start_date']),
            !empty($data['end_date']) ? sanitize($data['end_date']) : null,
            $admin['id']
        ];
        $params = array_merge($params, $extraValues);
        $stmt->execute($params);

        jsonResponse(['success' => true, 'id' => (int)$db->lastInsertId()], 201);
    }

    if ($method === 'PUT') {
        $admin = requireAdmin($db);
        $data = getJsonInput();

        if (empty($data['id'])) jsonResponse(['error' => 'ID required'], 400);

        $fields = [];
        $values = [];
        $allowed = ['title', 'description', 'prize_pool', 'max_teams', 'status', 'registration_open'];

        if (hasColumn($db, 'tournaments', 'format')) $allowed[] = 'format';

        foreach ($allowed as $field) {
            if (isset($data[$field])) {
                $fields[] = "$field = ?";
                $values[] = is_int($data[$field]) ? $data[$field] : sanitize($data[$field]);
            }
        }

        if (empty($fields)) jsonResponse(['error' => 'No fields to update'], 400);

        $values[] = intval($data['id']);
        $sql = "UPDATE tournaments SET " . implode(', ', $fields) . " WHERE id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute($values);

        jsonResponse(['success' => true, 'message' => 'Updated']);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);

} catch (PDOException $e) {
    error_log('Tournaments error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
