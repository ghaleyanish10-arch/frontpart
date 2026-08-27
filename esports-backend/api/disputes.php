<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

try {
    if (!tableExists($db, 'disputes')) {
        jsonResponse(['error' => 'Disputes feature requires database migration. Run migrate.sql.'], 503);
    }

    if ($method === 'POST') {
        $user = requireAuth();
        checkRateLimit('dispute_' . $user['user_id'], 5, 300);

        $data = getJsonInput();
        validateRequired($data, ['match_id', 'reason', 'description']);

        $matchId = intval($data['match_id']);
        $reason = sanitize($data['reason']);
        $description = sanitize($data['description']);

        $allowedReasons = ['score_error', 'rule_violation', 'cheating', 'technical', 'other'];
        if (!in_array($reason, $allowedReasons, true)) {
            jsonResponse(['error' => 'Invalid reason type'], 400);
        }

        $stmt = $db->prepare("SELECT id, status FROM matches WHERE id = ? LIMIT 1");
        $stmt->execute([$matchId]);
        $match = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$match) {
            jsonResponse(['error' => 'Match not found'], 404);
        }

        if ($match['status'] === 'disputed') {
            jsonResponse(['error' => 'Match already has an open dispute'], 409);
        }

        $stmt = $db->prepare("SELECT id FROM disputes WHERE match_id = ? AND status IN ('open', 'under_review') LIMIT 1");
        $stmt->execute([$matchId]);
        if ($stmt->fetch()) {
            jsonResponse(['error' => 'Match already has an open dispute'], 409);
        }

        $stmt = $db->prepare("
            INSERT INTO disputes (match_id, reporter_id, reporter_team, reason, description)
            VALUES (?, ?, NULL, ?, ?)
        ");
        $stmt->execute([$matchId, $user['user_id'], $reason, $description]);

        $stmt = $db->prepare("UPDATE matches SET status = 'disputed' WHERE id = ?");
        $stmt->execute([$matchId]);

        jsonResponse(['success' => true, 'id' => (int) $db->lastInsertId(), 'message' => 'Dispute submitted'], 201);
    }

    if ($method === 'GET') {
        $user = requireAuth();
        $pag = getPagination();

        $countStmt = $db->prepare("SELECT COUNT(*) FROM disputes WHERE reporter_id = ?");
        $countStmt->execute([$user['user_id']]);
        $total = (int) $countStmt->fetchColumn();

        $sql = "
            SELECT
                d.*,
                m.team1_score, m.team2_score,
                t1.name AS team1_name,
                t2.name AS team2_name
            FROM disputes d
            LEFT JOIN matches m ON d.match_id = m.id
            LEFT JOIN teams t1 ON m.team1_id = t1.id
            LEFT JOIN teams t2 ON m.team2_id = t2.id
            WHERE d.reporter_id = ?
            ORDER BY d.created_at DESC
            LIMIT ? OFFSET ?
        ";
        $stmt = $db->prepare($sql);
        $stmt->execute([$user['user_id'], $pag['limit'], $pag['offset']]);
        $disputes = $stmt->fetchAll(PDO::FETCH_ASSOC);

        jsonResponse([
            'success' => true,
            'pagination' => paginationResponse($total, $pag['page'], $pag['limit']),
            'data' => $disputes,
        ]);
    }

    jsonResponse(['error' => 'Method not allowed'], 405);
} catch (PDOException $e) {
    error_log('Disputes error: ' . $e->getMessage());
    jsonResponse(['error' => 'Database error'], 500);
}
