<?php
require_once __DIR__ . '/../config/config.php';

// Flush any stray output (PHP warnings, BOM, etc.) before sending headers
if (ob_get_length()) { ob_clean(); }

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_PRETTY_PRINT);
    exit;
}

function getJsonInput() {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    return is_array($data) ? $data : [];
}

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    return base64_decode(strtr($data, '-_', '+/'));
}

function generateToken($userId) {
    $header = json_encode(['alg' => 'HS256', 'typ' => 'JWT']);
    $payload = json_encode([
        'user_id' => (int)$userId,
        'iat' => time(),
        'exp' => time() + JWT_EXPIRY
    ]);

    $h = base64UrlEncode($header);
    $p = base64UrlEncode($payload);
    $sig = hash_hmac('sha256', $h . '.' . $p, JWT_SECRET, true);
    $s = base64UrlEncode($sig);

    return $h . '.' . $p . '.' . $s;
}

function verifyToken() {
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $auth = '';

    foreach ($headers as $k => $v) {
        if (strtolower($k) === 'authorization') {
            $auth = $v;
            break;
        }
    }

    if (!$auth || !preg_match('/Bearer\s+(.+)/i', $auth, $m)) {
        return false;
    }

    $token = trim($m[1]);
    $parts = explode('.', $token);

    if (count($parts) !== 3) return false;

    [$he, $pe, $se] = $parts;

    $expected = base64UrlEncode(hash_hmac('sha256', $he . '.' . $pe, JWT_SECRET, true));

    if (!hash_equals($expected, $se)) return false;

    $payload = json_decode(base64UrlDecode($pe), true);

    if (!$payload || !isset($payload['exp']) || $payload['exp'] < time()) {
        return false;
    }

    return $payload;
}

function requireAuth() {
    $user = verifyToken();
    if (!$user) {
        jsonResponse(['success' => false, 'message' => 'Unauthorized'], 401);
    }
    return $user;
}

function requireAdmin($db) {
    $user = requireAuth();
    $stmt = $db->prepare("SELECT id, username, email, role FROM users WHERE id = ? LIMIT 1");
    $stmt->execute([$user['user_id']]);
    $u = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$u || $u['role'] !== 'admin') {
        jsonResponse(['success' => false, 'message' => 'Admin only'], 403);
    }
    return $u;
}

function sanitize($input) {
    return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
}

function validateRequired($data, $fields) {
    foreach ($fields as $field) {
        if (empty($data[$field]) && $data[$field] !== '0' && $data[$field] !== 0) {
            jsonResponse(['error' =>ucfirst(str_replace('_', ' ', $field)) . ' is required'], 422);
        }
    }
}

function uploadImage($file, $dir = 'uploads/') {
    if (empty($file['tmp_name'])) return null;

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    $allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!in_array($mime, $allowed)) {
        jsonResponse(['error' => 'Invalid image type'], 400);
    }

    if ($file['size'] > UPLOAD_MAX_SIZE) {
        jsonResponse(['error' => 'Image too large (max 5MB)'], 400);
    }

    if (!is_dir($dir)) mkdir($dir, 0755, true);

    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/gif' => 'gif', 'image/webp' => 'webp'];
    $name = bin2hex(random_bytes(16)) . '.' . ($ext[$mime] ?? 'jpg');
    $path = $dir . $name;

    return move_uploaded_file($file['tmp_name'], $path) ? $path : null;
}

function getPagination() {
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = min(100, max(1, (int)($_GET['limit'] ?? 20)));
    $offset = ($page - 1) * $limit;
    return ['page' => $page, 'limit' => $limit, 'offset' => $offset];
}

function paginationResponse($total, $page, $limit) {
    return [
        'page' => $page,
        'limit' => $limit,
        'total' => (int)$total,
        'total_pages' => (int)ceil($total / $limit),
    ];
}

function checkRateLimit($key, $maxAttempts = 10, $windowSeconds = 60) {
    $dir = sys_get_temp_dir() . '/arenax_ratelimit';
    if (!is_dir($dir)) mkdir($dir, 0755, true);

    $file = $dir . '/' . preg_replace('/[^a-zA-Z0-9_]/', '_', $key);
    $now = time();

    $attempts = [];
    if (file_exists($file)) {
        $data = json_decode(file_get_contents($file), true);
        if (is_array($data)) {
            $attempts = array_filter($data, fn($t) => $t > $now - $windowSeconds);
        }
    }

    if (count($attempts) >= $maxAttempts) {
        jsonResponse(['error' => 'Too many requests. Try again later.'], 429);
    }

    $attempts[] = $now;
    file_put_contents($file, json_encode(array_values($attempts)));
}

function tableExists($db, $table) {
    static $cache = [];
    if (isset($cache[$table])) return $cache[$table];
    $stmt = $db->prepare("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?");
    $stmt->execute([DB_NAME, $table]);
    $cache[$table] = (bool)$stmt->fetchColumn();
    return $cache[$table];
}

function safeQuery($db, $sql, $params = [], $default = []) {
    try {
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
        return $default;
    }
}

function safeCount($db, $sql, $params = []) {
    try {
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    } catch (PDOException $e) {
        return 0;
    }
}
