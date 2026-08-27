<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['error' => 'POST only'], 405);
}

requireAuth();

if (!isset($_FILES['image'])) {
    jsonResponse(['error' => 'No image uploaded'], 400);
}

$type = $_GET['type'] ?? 'general';
$allowedDirs = ['teams' => 'uploads/teams/', 'avatars' => 'uploads/avatars/', 'tournaments' => 'uploads/tournaments/'];
$dir = $allowedDirs[$type] ?? 'uploads/';

$path = uploadImage($_FILES['image'], $dir);

if ($path) {
    jsonResponse([
        'success' => true,
        'url' => BASE_URL . '/' . $path,
        'path' => $path
    ]);
} else {
    jsonResponse(['error' => 'Upload failed'], 500);
}
