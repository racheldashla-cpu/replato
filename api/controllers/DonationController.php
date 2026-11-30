<?php
final class DonationController
{
    public static function index(): void
    {
        Response::ok(['donations' => Donation::all()]);
    }

    public static function requests(): void
    {
        Response::ok(['requests' => Donation::requests()]);
    }

    public static function store(): void
    {
        $account = Auth::requireRole(['business', 'admin']);
        $donation = Donation::create(Response::body(), $account);
        Response::json([
            'ok' => true,
            'donation' => $donation,
            'message' => 'Donación registrada con trazabilidad.',
        ], 201);
    }

    public static function advance(string $id): void
    {
        $account = Auth::requireRole(['business', 'admin', 'nonprofit']);
        $donation = Donation::advance($id, $account);
        Response::ok([
            'donation' => $donation,
            'message' => 'Etapa de la donación actualizada.',
        ]);
    }
}
