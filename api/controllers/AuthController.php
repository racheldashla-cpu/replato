<?php
final class AuthController
{
    public static function login(): void
    {
        $body = Response::body();
        $result = Auth::login(
            (string) ($body['email'] ?? ''),
            (string) ($body['password'] ?? '')
        );
        Response::ok([
            'account' => $result['account'],
            'token' => $result['token'],
            'message' => 'Sesión iniciada correctamente.',
        ]);
    }

    public static function me(): void
    {
        $account = Auth::requireAccount();
        Response::ok(['account' => Auth::publicAccount($account)]);
    }

    public static function logout(): void
    {
        Auth::logout(Auth::bearer());
        Response::ok(['message' => 'Sesión cerrada.']);
    }
}
