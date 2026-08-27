<?php
error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ob_start();

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$db = getDB();

function userHasColumn($db, $col) {
    $stmt = $db->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = ?");
    $stmt->execute([DB_NAME, $col]);
    return (bool)$stmt->fetchColumn();
}

/* --------------------------------------------------------------- */
/* REGISTER                                                         */
/* --------------------------------------------------------------- */
if ($method === 'POST' && $action === 'register') {
    checkRateLimit('register_' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 5, 300);

    $data = getJsonInput();
    if (!is_array($data)) jsonResponse(['error' => 'Invalid or missing JSON body'], 400);

    validateRequired($data, ['username', 'email', 'password']);

    $username = sanitize($data['username'] ?? '');
    $email    = sanitize($data['email'] ?? '');
    $password = $data['password'] ?? '';

    if (strlen($username) < 3 || strlen($username) > 30) {
        jsonResponse(['error' => 'Username must be 3-30 characters'], 400);
    }
    if (!preg_match('/^[a-zA-Z0-9_]+$/', $username)) {
        jsonResponse(['error' => 'Username may only contain letters, numbers, underscores'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['error' => 'Invalid email'], 400);
    }
    if (strlen($password) < 6 || strlen($password) > 128) {
        jsonResponse(['error' => 'Password must be 6-128 characters'], 400);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);

    try {
        $stmt = $db->prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)");
        $stmt->execute([$username, $email, $hash]);
        $id = $db->lastInsertId();
        $token = generateToken($id);

        jsonResponse([
            'success' => true,
            'token' => $token,
            'user' => [
                'id' => (int)$id,
                'username' => $username,
                'email' => $email,
                'role' => 'player',
            ],
        ], 201);
    } catch (PDOException $e) {
        error_log('Register PDOException: ' . $e->getMessage());
        jsonResponse(['error' => 'Username or email already taken'], 409);
    }
}

/* --------------------------------------------------------------- */
/* LOGIN                                                             */
/* --------------------------------------------------------------- */
if ($method === 'POST' && $action === 'login') {
    checkRateLimit('login_' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 10, 60);

    $data = getJsonInput();
    if (!is_array($data)) jsonResponse(['error' => 'Invalid or missing JSON body'], 400);

    validateRequired($data, ['email', 'password']);

    $email = sanitize($data['email'] ?? '');

    try {
        $stmt = $db->prepare("SELECT id, username, email, password, role, avatar FROM users WHERE email = ? LIMIT 1");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($data['password'] ?? '', $user['password'])) {
            jsonResponse(['error' => 'Invalid email or password'], 401);
        }

        if (userHasColumn($db, 'last_login_at')) {
            $stmt = $db->prepare("UPDATE users SET last_login_at = NOW() WHERE id = ?");
            $stmt->execute([$user['id']]);
        }

        $token = generateToken($user['id']);

        jsonResponse([
            'success' => true,
            'token' => $token,
            'user' => [
                'id' => (int)$user['id'],
                'username' => $user['username'],
                'email' => $user['email'],
                'role' => $user['role'],
                'avatar' => $user['avatar'],
            ],
        ]);
    } catch (PDOException $e) {
        error_log('Login PDOException: ' . $e->getMessage());
        jsonResponse(['error' => 'Login failed'], 500);
    }
}

/* --------------------------------------------------------------- */
/* ME                                                                */
/* --------------------------------------------------------------- */
if ($method === 'GET' && $action === 'me') {
    $user = requireAuth();

    try {
        $extraCols = [];
        foreach (['bio','country','is_banned'] as $col) {
            if (userHasColumn($db, $col)) $extraCols[] = $col;
        }
        $baseCols = 'id, username, email, role, avatar, created_at';
        $allCols = $baseCols . (count($extraCols) ? ', ' . implode(', ', $extraCols) : '');

        $stmt = $db->prepare("SELECT {$allCols} FROM users WHERE id = ? LIMIT 1");
        $stmt->execute([$user['user_id']]);
        $u = $stmt->fetch();

        if (!$u) jsonResponse(['error' => 'User not found'], 404);

        $u['id'] = (int)$u['id'];
        jsonResponse(['success' => true, 'user' => $u]);
    } catch (PDOException $e) {
        error_log('Me PDOException: ' . $e->getMessage());
        jsonResponse(['error' => 'Failed to fetch user'], 500);
    }
}

jsonResponse(['error' => 'Invalid action'], 400);
