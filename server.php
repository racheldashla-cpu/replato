<?php
/**
 * Router para el servidor embebido de PHP.
 *
 *   C:\xampp\php\php.exe -S 127.0.0.1:8124 server.php
 *
 * - Sirve index.html y los archivos estáticos del proyecto.
 * - Envía /api/... al front controller de la API.
 */
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');

if ($path === '/api' || str_starts_with($path, '/api/')) {
    require __DIR__ . '/api/index.php';
    return true;
}

if ($path === '/' || $path === '/index.html') {
    header('Content-Type: text/html; charset=utf-8');
    readfile(__DIR__ . '/index.html');
    return true;
}

$file = realpath(__DIR__ . $path);
$root = realpath(__DIR__);
if ($file && $root && str_starts_with($file, $root) && is_file($file)) {
    return false; // El servidor embebido entrega el archivo estático.
}

http_response_code(404);
header('Content-Type: text/html; charset=utf-8');
echo '<!doctype html><meta charset="utf-8"><title>404</title><h1>404</h1><p>No encontramos esta ruta.</p><p><a href="/">Volver a REPLATO</a></p>';
return true;
