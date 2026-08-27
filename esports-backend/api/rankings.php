<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

header('Content-Type: application/json');

try {
    $db = getDB();
    $gameId = $_GET['game_id'] ?? null;
    $pag = getPagination();

    $countSql = "SELECT COUNT(*) FROM rankings r INNER JOIN teams t ON t.id = r.team_id WHERE t.is_active = 1";
    $countParams = [];
    if ($gameId) {
        $countSql .= " AND r.game_id = ?";
        $countParams[] = intval($gameId);
    }
    $countStmt = $db->prepare($countSql);
    $countStmt->execute($countParams);
    $total = $countStmt->fetchColumn();

    $sql = "
        SELECT
            r.id, r.team_id, r.game_id, r.wins, r.losses, r.draws, r.points, r.rank_position,
            t.name AS team_name, t.slug AS team_slug, t.logo AS team_logo, t.country AS team_country,
            g.name AS game_name
        FROM rankings r
        INNER JOIN teams t ON t.id = r.team_id
        INNER JOIN games g ON g.id = r.game_id
        WHERE t.is_active = 1
    ";
    $params = [];

    if ($gameId) {
        $sql .= " AND r.game_id = ?";
        $params[] = intval($gameId);
    }

    $sql .= " ORDER BY r.rank_position ASC, r.points DESC LIMIT ? OFFSET ?";
    $params[] = $pag['limit'];
    $params[] = $pag['offset'];

    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    jsonResponse([
        'success' => true,
        'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
        'data' => $stmt->fetchAll(PDO::FETCH_ASSOC),
    ]);

} catch (PDOException $e) {
    error_log('Rankings error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Database error'], 500);
}
