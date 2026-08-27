<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

function matchHasCol($db, $col) {
    static $cache = [];
    if (isset($cache[$col])) return $cache[$col];
    $stmt = $db->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'matches' AND COLUMN_NAME = ?");
    $stmt->execute([DB_NAME, $col]);
    $cache[$col] = (bool)$stmt->fetchColumn();
    return $cache[$col];
}

try {
    if ($method === 'GET') {
        $pag = getPagination();

        $countSql = "SELECT COUNT(*) FROM matches m LEFT JOIN games g ON m.game_id = g.id WHERE 1=1";
        $countParams = [];

        if (!empty($_GET['status'])) {
            $allowedStatus = ['scheduled', 'live', 'completed'];
            $status = sanitize($_GET['status']);
            if (in_array($status, $allowedStatus, true)) {
                $countSql .= " AND m.status = ?";
                $countParams[] = $status;
            }
        }
        if (!empty($_GET['tournament'])) {
            $countSql .= " AND m.tournament_id = ?";
            $countParams[] = intval($_GET['tournament']);
        }
        if (!empty($_GET['game'])) {
            $countSql .= " AND g.slug = ?";
            $countParams[] = sanitize($_GET['game']);
        }

        $countStmt = $db->prepare($countSql);
        $countStmt->execute($countParams);
        $total = $countStmt->fetchColumn();

        $extraCols = [];
        if (matchHasCol($db, 'round')) $extraCols[] = 'm.round';
        if (matchHasCol($db, 'bracket_position')) $extraCols[] = 'm.bracket_position';
        if (matchHasCol($db, 'winner_id')) $extraCols[] = 'm.winner_id';
        if (matchHasCol($db, 'submitted_by')) $extraCols[] = 'm.submitted_by';
        if (matchHasCol($db, 'submitted_at')) $extraCols[] = 'm.submitted_at';

        $baseCols = 'm.id, m.tournament_id, m.game_id, m.team1_id, m.team2_id, m.team1_name, m.team2_name, m.team1_score, m.team2_score, m.best_of, m.status, m.stream_url, m.match_date, m.created_at';
        $allCols = $baseCols . (count($extraCols) ? ', ' . implode(', ', $extraCols) : '');

        $winnerJoin = matchHasCol($db, 'winner_id') ? 'LEFT JOIN teams w ON m.winner_id = w.id' : '';

        $sql = "
            SELECT
                {$allCols},
                COALESCE(g.name, 'Unknown') as game_name,
                t1.name as team1_name_alias,
                t1.logo as team1_logo,
                t2.name as team2_name_alias,
                t2.logo as team2_logo,
                tour.title as tournament_title
                " . (matchHasCol($db, 'winner_id') ? ', w.name as winner_name' : '') . "
            FROM matches m
            LEFT JOIN games g ON m.game_id = g.id
            LEFT JOIN teams t1 ON m.team1_id = t1.id
            LEFT JOIN teams t2 ON m.team2_id = t2.id
            LEFT JOIN tournaments tour ON m.tournament_id = tour.id
            {$winnerJoin}
            WHERE 1=1
        ";
        $params = [];

        if (!empty($_GET['status'])) {
            $allowedStatus = ['scheduled', 'live', 'completed'];
            $status = sanitize($_GET['status']);
            if (in_array($status, $allowedStatus, true)) {
                $sql .= " AND m.status = ?";
                $params[] = $status;
            }
        }

        if (!empty($_GET['tournament'])) {
            $sql .= " AND m.tournament_id = ?";
            $params[] = intval($_GET['tournament']);
        }

        if (!empty($_GET['game'])) {
            $sql .= " AND g.slug = ?";
            $params[] = sanitize($_GET['game']);
        }

        $sql .= " ORDER BY m.match_date DESC LIMIT ? OFFSET ?";
        $params[] = $pag['limit'];
        $params[] = $pag['offset'];

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $matches,
        ]);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);

} catch (PDOException $e) {
    error_log('Matches error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
