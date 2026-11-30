<?php
/**
 * REPLATO API — front controller.
 *
 * Ejecutar en local:
 *   php -S 127.0.0.1:8124 server.php
 *
 * Endpoints:
 *   POST   /api/auth/login
 *   POST   /api/auth/logout
 *   GET    /api/auth/me
 *   GET    /api/businesses
 *   GET    /api/offers
 *   GET    /api/offers/{id}
 *   POST   /api/offers
 *   PATCH  /api/offers/{id}
 *   DELETE /api/offers/{id}
 *   GET    /api/orders
 *   POST   /api/orders
 *   PATCH  /api/orders/{id}
 *   GET    /api/donations
 *   POST   /api/donations
 *   PATCH  /api/donations/{id}
 *   GET    /api/donation-requests
 *   GET    /api/impact/summary
 *   GET    /api/notifications
 */
declare(strict_types=1);

date_default_timezone_set('America/Bogota');

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

require_once __DIR__ . '/core/ApiException.php';
require_once __DIR__ . '/core/Response.php';
require_once __DIR__ . '/core/Database.php';
require_once __DIR__ . '/core/Auth.php';
require_once __DIR__ . '/core/Router.php';

require_once __DIR__ . '/models/Business.php';
require_once __DIR__ . '/models/Offer.php';
require_once __DIR__ . '/models/Order.php';
require_once __DIR__ . '/models/Donation.php';
require_once __DIR__ . '/models/Notification.php';
require_once __DIR__ . '/models/Impact.php';

require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/OfferController.php';
require_once __DIR__ . '/controllers/OrderController.php';
require_once __DIR__ . '/controllers/DonationController.php';
require_once __DIR__ . '/controllers/ImpactController.php';
require_once __DIR__ . '/controllers/NotificationController.php';

Response::cors();

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (str_starts_with($uri, '/api')) {
    $path = substr($uri, 4);
} else {
    $path = $uri;
}
$path = preg_replace('#/index\.php$#', '', $path) ?: '/';

$router = new Router();

$router->add('GET', '/', function (): void {
    Response::ok([
        'name' => 'REPLATO API',
        'version' => '1.0.0',
        'docs' => 'README.md',
        'database' => 'SQLite (api/data/replato.sqlite)',
        'endpoints' => [
            'POST /auth/login', 'GET /auth/me', 'POST /auth/logout',
            'GET /businesses',
            'GET /offers', 'GET /offers/{id}', 'POST /offers', 'PATCH /offers/{id}', 'DELETE /offers/{id}',
            'GET /orders', 'POST /orders', 'PATCH /orders/{id}',
            'GET /donations', 'POST /donations', 'PATCH /donations/{id}', 'GET /donation-requests',
            'GET /impact/summary', 'GET /notifications',
        ],
    ]);
});

$router->add('GET', '/health', function (): void {
    $pdo = Database::pdo();
    Response::ok([
        'status' => 'ok',
        'database' => 'sqlite',
        'accounts' => (int) $pdo->query('SELECT COUNT(*) FROM accounts')->fetchColumn(),
        'offers' => (int) $pdo->query('SELECT COUNT(*) FROM offers')->fetchColumn(),
        'orders' => (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'time' => date('c'),
    ]);
});

$router->add('POST', '/auth/login', [AuthController::class, 'login']);
$router->add('POST', '/auth/logout', [AuthController::class, 'logout']);
$router->add('GET', '/auth/me', [AuthController::class, 'me']);

$router->add('GET', '/businesses', function (): void {
    Response::ok(['businesses' => Business::all()]);
});

$router->add('GET', '/offers', [OfferController::class, 'index']);
$router->add('GET', '/offers/{id}', [OfferController::class, 'show']);
$router->add('POST', '/offers', [OfferController::class, 'store']);
$router->add('PATCH', '/offers/{id}', [OfferController::class, 'update']);
$router->add('DELETE', '/offers/{id}', [OfferController::class, 'destroy']);

$router->add('GET', '/orders', [OrderController::class, 'index']);
$router->add('POST', '/orders', [OrderController::class, 'store']);
$router->add('PATCH', '/orders/{id}', [OrderController::class, 'update']);

$router->add('GET', '/donations', [DonationController::class, 'index']);
$router->add('POST', '/donations', [DonationController::class, 'store']);
$router->add('PATCH', '/donations/{id}', [DonationController::class, 'advance']);
$router->add('GET', '/donation-requests', [DonationController::class, 'requests']);

$router->add('GET', '/impact/summary', [ImpactController::class, 'summary']);
$router->add('GET', '/notifications', [NotificationController::class, 'index']);

try {
    $router->dispatch($method, $path);
} catch (ApiException $e) {
    Response::error($e->status, $e->getMessage(), $e->details);
} catch (Throwable $e) {
    error_log('[REPLATO API] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    Response::error(500, 'Ocurrió un error interno. Revisa el log del servidor.');
}
