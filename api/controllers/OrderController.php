<?php
final class OrderController
{
    public static function index(): void
    {
        $account = Auth::requireAccount();
        Response::ok(['orders' => Order::forAccount($account)]);
    }

    public static function store(): void
    {
        $account = Auth::requireAccount();
        $order = Order::create(Response::body(), $account);
        Response::json([
            'ok' => true,
            'order' => $order,
            'message' => 'Reserva creada correctamente.',
        ], 201);
    }

    public static function update(string $id): void
    {
        $account = Auth::requireAccount();
        $body = Response::body();
        $order = Order::updateStatus($id, Response::str($body, 'status'), $account);
        Response::ok([
            'order' => $order,
            'message' => $order['status'] === 'picked' ? 'Pedido marcado como recogido.' : 'Reserva cancelada.',
        ]);
    }
}
