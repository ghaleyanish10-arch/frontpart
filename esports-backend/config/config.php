<?php
/**
 * Load .env file into constants.
 * Never commit .env to version control.
 */

function loadEnv($path) {
    if (!file_exists($path)) {
        http_response_code(500);
        die(json_encode(['error' => 'Server misconfiguration']));
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') continue;
        if (strpos($line, '=') === false) continue;
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value);
        if (!defined($key)) {
            define($key, $value);
        }
    }
}

loadEnv(__DIR__ . '/../.env');

date_default_timezone_set('Asia/Kathmandu');
