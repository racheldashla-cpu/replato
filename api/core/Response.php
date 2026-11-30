<?php
/**
 * Respuestas JSON uniformes y utilidades de entrada.
 * Contrato: { ok: true, ...datos } o { ok: false, error, message, details }.
 */
final class Response
{
    public static function cors(): void
    {
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
        header('Access-Control-Max-Age: 86400');
    }

    public static function json($data, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function ok(array $data = []): void
    {
        self::json(array_merge(['ok' => true], $data));
    }

    public static function error(int $status, string $message, ?array $details = null): void
    {
        self::json([
            'ok' => false,
            'error' => $message,
            'message' => $message,
            'details' => $details,
        ], $status);
    }

    /** Lee y valida el cuerpo JSON de la petición. */
    public static function body(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $data = json_decode($raw, true);
        if (!is_array($data)) {
            throw new ApiException(400, 'El cuerpo de la petición debe ser JSON válido.');
        }
        return $data;
    }

    /** Devuelve un valor string recortado del cuerpo. */
    public static function str(array $body, string $key, string $default = ''): string
    {
        return trim((string) ($body[$key] ?? $default));
    }

    /** Devuelve un valor numérico del cuerpo. */
    public static function num(array $body, string $key): float
    {
        return (float) ($body[$key] ?? 0);
    }

    /** Devuelve un booleano tolerante a true/1/"true". */
    public static function bool(array $body, string $key, bool $default = false): bool
    {
        if (!array_key_exists($key, $body)) {
            return $default;
        }
        $value = $body[$key];
        if (is_bool($value)) {
            return $value;
        }
        return in_array(strtolower((string) $value), ['1', 'true', 'yes', 'on'], true);
    }
}
