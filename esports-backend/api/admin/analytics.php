<?php
error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);
ini_set('display_errors', '0');
ob_start();

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../includes/functions.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

if ($method !== 'GET') {
    jsonResponse(['error' => 'Method not allowed'], 405);
}

$admin = requireAdmin($db);

function safeCount($db, $sql, $params = []) {
    try {
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    } catch (PDOException $e) {
        return 0;
    }
}

try {
    $data = [
        'total_users'              => safeCount($db, "SELECT COUNT(*) FROM users"),
        'total_teams'              => safeCount($db, "SELECT COUNT(*) FROM teams WHERE is_active = 1"),
        'total_tournaments'        => safeCount($db, "SELECT COUNT(*) FROM tournaments"),
        'total_matches'            => safeCount($db, "SELECT COUNT(*) FROM matches"),
        'active_tournaments'       => safeCount($db, "SELECT COUNT(*) FROM tournaments WHERE status = 'ongoing'"),
        'live_matches'             => safeCount($db, "SELECT COUNT(*) FROM matches WHERE status = 'live'"),
        'pending_disputes'         => safeCount($db, "SELECT COUNT(*) FROM disputes WHERE status = 'open'"),
        'users_joined_this_month'  => safeCount($db, "SELECT COUNT(*) FROM users WHERE created_at >= DATE_FORMAT(NOW(), '%Y-%m-01')"),
        'registrations_this_month' => safeCount($db, "SELECT COUNT(*) FROM registrations WHERE registered_at >= DATE_FORMAT(NOW(), '%Y-%m-01')"),
        'total_prize_pool'         => (float) safeCount($db, "SELECT COALESCE(SUM(prize_pool), 0) FROM tournaments"),
    ];

    jsonResponse(['success' => true, 'data' => $data]);
} catch (PDOException $e) {
    error_log('Analytics error: ' . $e->getMessage());
    jsonResponse(['error' => 'Failed to fetch analytics'], 500);
}
