<?php
/**
 * Enrutador mínimo estilo REST para el front controller.
 * Las rutas se registran como método + patrón, por ejemplo:
 *   $router->add('GET', '/offers/{id}', [OfferController::class, 'show']);
 */
final class Router
{
    private array $routes = [];

    public function add(string $method, string $pattern, callable $handler): void
    {
        $regex = '#^' . preg_replace('/\{([a-zA-Z_]+)\}/', '([^/]+)', rtrim($pattern, '/')) . '/?$#';
        $this->routes[] = [
            'method' => strtoupper($method),
            'regex' => $regex,
            'handler' => $handler,
        ];
    }

    public function dispatch(string $method, string $path): void
    {
        $method = strtoupper($method);
        $path = '/' . trim($path, '/');

        foreach ($this->routes as $route) {
            if ($route['method'] !== $method) {
                continue;
            }
            if (preg_match($route['regex'], $path, $matches)) {
                array_shift($matches);
                call_user_func_array($route['handler'], array_map('urldecode', $matches));
                return;
            }
        }

        throw new ApiException(404, 'Endpoint no encontrado: ' . $method . ' ' . $path);
    }
}
