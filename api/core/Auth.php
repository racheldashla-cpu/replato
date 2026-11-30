<?php
/**
 * Autenticación por token Bearer y control de roles.
 * Roles: client, business, nonprofit, admin.
 */
final class Auth
{
    public static function bearer(): ?string
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
        if ($header === '' && function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
        }
        if (preg_match('/^Bearer\s+(.+)$/i', trim($header), $m)) {
            return trim($m[1]);
        }
        return null;
    }

    /** Devuelve la cuenta de la sesión o null. */
    public static function account(): ?array
    {
        $token = self::bearer();
        if (!$token) {
            return null;
        }
        $stmt = Database::pdo()->prepare(
            'SELECT a.* FROM sessions s
             JOIN accounts a ON a.id = s.account_id
             WHERE s.token = :token AND s.expires_at > :now'
        );
        $stmt->execute([':token' => $token, ':now' => date('c')]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function requireAccount(): array
    {
        $account = self::account();
        if (!$account) {
            throw new ApiException(401, 'Inicia sesión para continuar.');
        }
        return $account;
    }

    public static function requireRole(array $roles): array
    {
        $account = self::requireAccount();
        if (!in_array($account['role'], $roles, true)) {
            throw new ApiException(403, 'Tu rol no tiene permiso para esta acción.');
        }
        return $account;
    }

    /** Convierte la fila de base de datos en la cuenta pública que usa el frontend. */
    public static function publicAccount(array $row): array
    {
        return [
            'id' => $row['id'],
            'role' => $row['role'],
            'name' => $row['name'],
            'email' => $row['email'],
            'emoji' => $row['emoji'],
            'subtitle' => $row['subtitle'],
            'description' => $row['description'],
            'businessId' => $row['business_id'] ?? null,
            'orgId' => $row['org_id'] ?? null,
        ];
    }

    public static function login(string $email, string $password): array
    {
        $email = strtolower(trim($email));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new ApiException(422, 'Escribe un correo válido, por ejemplo cliente@replato.co.');
        }
        if (strlen($password) < 6) {
            throw new ApiException(422, 'La contraseña debe tener al menos 6 caracteres.');
        }

        $stmt = Database::pdo()->prepare('SELECT * FROM accounts WHERE lower(email) = :email');
        $stmt->execute([':email' => $email]);
        $account = $stmt->fetch();

        if (!$account || !password_verify($password, $account['password_hash'])) {
            throw new ApiException(401, 'Correo o contraseña incorrectos. Usa una cuenta demo si es tu primera vez.');
        }

        $pdo = Database::pdo();
        $pdo->prepare('DELETE FROM sessions WHERE expires_at <= :now')->execute([':now' => date('c')]);

        $token = bin2hex(random_bytes(24));
        $stmt = $pdo->prepare(
            'INSERT INTO sessions (token, account_id, expires_at) VALUES (:token, :account, :expires)'
        );
        $stmt->execute([
            ':token' => $token,
            ':account' => $account['id'],
            ':expires' => date('c', time() + 7 * 24 * 60 * 60),
        ]);

        return [
            'account' => self::publicAccount($account),
            'token' => $token,
        ];
    }

    public static function logout(?string $token): void
    {
        if (!$token) {
            return;
        }
        $stmt = Database::pdo()->prepare('DELETE FROM sessions WHERE token = :token');
        $stmt->execute([':token' => $token]);
    }
}
