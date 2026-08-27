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

try {
    $totalUsers = (int) $db->query("SELECT COUNT(*) FROM users")->fetchColumn();
    $totalTeams = (int) $db->query("SELECT COUNT(*) FROM teams WHERE is_active = 1")->fetchColumn();
    $totalTournaments = (int) $db->query("SELECT COUNT(*) FROM tournaments")->fetchColumn();
    $totalMatches = (int) $db->query("SELECT COUNT(*) FROM matches")->fetchColumn();

    $stmt = $db->prepare("SELECT COUNT(*) FROM tournaments WHERE status = 'ongoing'");
    $stmt->execute();
    $activeTournaments = (int) $stmt->fetchColumn();

    $stmt = $db->prepare("SELECT COUNT(*) FROM matches WHERE status = 'live'");
    $stmt->execute();
    $liveMatches = (int) $stmt->fetchColumn();

    $stmt = $db->prepare("SELECT COUNT(*) FROM disputes WHERE status = 'open'");
    $stmt->execute();
    $pendingDisputes = (int) $stmt->fetchColumn();

    $stmt = $db->prepare("SELECT COUNT(*) FROM users WHERE created_at >= DATE_FORMAT(NOW(), '%Y-%m-01')");
    $stmt->execute();
    $usersJoinedThisMonth = (int) $stmt->fetchColumn();

    $stmt = $db->prepare("SELECT COUNT(*) FROM registrations WHERE registered_at >= DATE_FORMAT(NOW(), '%Y-%m-01')");
    $stmt->execute();
    $registrationsThisMonth = (int) $stmt->fetchColumn();

    $prizeTotal = (float) $db->query("SELECT COALESCE(SUM(prize_pool), 0) FROM tournaments")->fetchColumn();

    jsonResponse([
        'success' => true,
        'data' => [
            'total_users' => $totalUsers,
            'total_teams' => $totalTeams,
            'total_tournaments' => $totalTournaments,
            'total_matches' => $totalMatches,
            'active_tournaments' => $activeTournaments,
            'live_matches' => $liveMatches,
            'pending_disputes' => $pendingDisputes,
            'users_joined_this_month' => $usersJoinedThisMonth,
            'registrations_this_month' => $registrationsThisMonth,
            'tournament_prize_total' => $prizeTotal,
        ],
    ]);
} catch (PDOException $e) {
    error_log('Analytics error: ' . $e->getMessage());
    jsonResponse(['error' => 'Failed to fetch analytics'], 500);
}
