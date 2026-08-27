<?php
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/includes/functions.php';

$dbStatus = 'connected';

try {
    $db = getDB();
    $stmt = $db->query("SELECT 1");
    $stmt->fetch();
} catch (Exception $e) {
    $dbStatus = 'error';
    error_log('Health check failed: ' . $e->getMessage());
}

$api = [
    'success' => $dbStatus === 'connected',
    'name' => 'ArenaX Esports API',
    'version' => '1.0.0',
    'timestamp' => date('Y-m-d H:i:s T'),
    'database' => $dbStatus,
    'endpoints' => [
        'GET  /api/games.php' => 'List all games',
        'GET  /api/teams.php' => 'List all teams',
        'GET  /api/tournaments.php?status=upcoming' => 'Upcoming tournaments',
        'GET  /api/matches.php?status=live' => 'Live matches',
        'GET  /api/rankings.php' => 'Leaderboard',
        'POST /api/auth.php?action=login' => 'Login',
        'POST /api/register.php' => 'Tournament signup'
    ]
];

if ($dbStatus === 'error') {
    http_response_code(500);
}

echo json_encode($api, JSON_PRETTY_PRINT);
