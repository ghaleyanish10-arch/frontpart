<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

header('Content-Type: application/json');
$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

try {

    if ($method === 'GET') {
        if (empty($_GET['tournament'])) {
            jsonResponse(['success' => false, 'message' => 'Tournament ID required'], 400);
        }

        $stmt = $db->prepare("
            SELECT r.*, t.name as team_name, u.username as user_username
            FROM registrations r
            LEFT JOIN teams t ON r.team_id = t.id
            LEFT JOIN users u ON r.user_id = u.id
            WHERE r.tournament_id = ?
            ORDER BY r.registered_at DESC
        ");
        $stmt->execute([intval($_GET['tournament'])]);

        jsonResponse(['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    if ($method === 'POST') {
        checkRateLimit('register_tournament_' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 10, 60);

        $data = getJsonInput();
        validateRequired($data, ['tournament_id', 'player_name', 'player_email']);

        $playerEmail = sanitize($data['player_email']);
        if (!filter_var($playerEmail, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['success' => false, 'message' => 'Invalid email'], 400);
        }

        $tournamentId = intval($data['tournament_id']);

        $db->beginTransaction();

        try {
            $stmt = $db->prepare("
                SELECT t.*, COUNT(r.id) as registered_count
                FROM tournaments t
                LEFT JOIN registrations r ON t.id = r.tournament_id AND r.status = 'approved'
                WHERE t.id = ?
                GROUP BY t.id
                FOR UPDATE
            ");
            $stmt->execute([$tournamentId]);
            $tournament = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$tournament) {
                $db->rollBack();
                jsonResponse(['success' => false, 'message' => 'Tournament not found'], 404);
            }
            if ($tournament['status'] !== 'upcoming') {
                $db->rollBack();
                jsonResponse(['success' => false, 'message' => 'Registration is closed'], 400);
            }
            if ($tournament['registered_count'] >= $tournament['max_teams']) {
                $db->rollBack();
                jsonResponse(['success' => false, 'message' => 'Tournament is full'], 400);
            }

            $stmt = $db->prepare("SELECT id FROM registrations WHERE tournament_id = ? AND player_email = ? LIMIT 1");
            $stmt->execute([$tournamentId, $playerEmail]);
            if ($stmt->fetch()) {
                $db->rollBack();
                jsonResponse(['success' => false, 'message' => 'Already registered'], 409);
            }

            $userId = null;
            $tokenData = verifyToken();
            if ($tokenData) $userId = $tokenData['user_id'];

            $stmt = $db->prepare("
                INSERT INTO registrations
                (tournament_id, user_id, team_id, player_name, player_email, player_discord, status)
                VALUES (?, ?, ?, ?, ?, ?, 'pending')
            ");
            $stmt->execute([
                $tournamentId,
                $userId,
                !empty($data['team_id']) ? intval($data['team_id']) : null,
                sanitize($data['player_name']),
                $playerEmail,
                sanitize($data['player_discord'] ?? '')
            ]);

            $db->commit();

            jsonResponse([
                'success' => true,
                'message' => 'Registered! Pending approval.',
                'id' => (int)$db->lastInsertId()
            ], 201);

        } catch (Exception $e) {
            $db->rollBack();
            throw $e;
        }
    }

    if ($method === 'PUT') {
        $admin = requireAdmin($db);
        $id = $_GET['id'] ?? null;
        if (!$id) jsonResponse(['success' => false, 'message' => 'ID required'], 422);

        $data = getJsonInput();
        $status = $data['status'] ?? '';
        $allowed = ['pending', 'approved', 'rejected'];

        if (!in_array($status, $allowed, true)) {
            jsonResponse(['success' => false, 'message' => 'Invalid status. Must be: pending, approved, or rejected'], 422);
        }

        $stmt = $db->prepare("UPDATE registrations SET status = ? WHERE id = ?");
        $stmt->execute([$status, intval($id)]);

        jsonResponse(['success' => true, 'message' => 'Status updated to ' . $status]);
    }

    jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);

} catch (PDOException $e) {
    error_log('Registration error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Database error'], 500);
}
