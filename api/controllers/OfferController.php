<?php
final class OfferController
{
    public static function index(): void
    {
        $q = trim((string) ($_GET['q'] ?? ''));
        $category = trim((string) ($_GET['category'] ?? ''));
        $includeInactive = !empty($_GET['all']);
        $businessId = trim((string) ($_GET['business'] ?? ''));

        // Solo negocios/admin pueden pedir publicaciones pausadas.
        if ($includeInactive) {
            Auth::requireRole(['business', 'admin']);
        }

        Response::ok([
            'offers' => Offer::all($q, $category, $includeInactive, $businessId ?: null),
        ]);
    }

    public static function show(string $id): void
    {
        $offer = Offer::find($id);
        if (!$offer) {
            throw new ApiException(404, 'El paquete no existe.');
        }
        $business = Business::find($offer['businessId']);
        Response::ok(['offer' => $offer, 'business' => $business]);
    }

    public static function store(): void
    {
        $account = Auth::requireRole(['business', 'admin']);
        $body = Response::body();

        $title = Response::str($body, 'title');
        $contentsRaw = $body['contents'] ?? '';
        $contents = is_array($contentsRaw)
            ? array_values(array_filter(array_map('trim', $contentsRaw)))
            : array_values(array_filter(array_map('trim', explode(',', (string) $contentsRaw))));
        $original = (int) Response::num($body, 'original');
        $price = (int) Response::num($body, 'price');
        $qty = (int) Response::num($body, 'qty');
        $kg = Response::num($body, 'kg');
        $from = Response::str($body, 'from');
        $to = Response::str($body, 'to');

        if (mb_strlen($title) < 4) {
            throw new ApiException(422, 'Describe el paquete en pocas palabras.');
        }
        if (!$contents) {
            throw new ApiException(422, 'Cuéntale al cliente qué incluye el paquete.');
        }
        if ($original < 1000) {
            throw new ApiException(422, 'El precio normal debe ser mayor a $1.000.');
        }
        if ($price <= 0) {
            throw new ApiException(422, 'Define un precio mayor a cero.');
        }
        if ($price >= $original) {
            throw new ApiException(422, 'El precio REPLATO debe ser menor al precio normal.');
        }
        if ($qty < 1 || $qty > 50) {
            throw new ApiException(422, 'Publica entre 1 y 50 paquetes.');
        }
        if ($kg <= 0) {
            throw new ApiException(422, 'Indica el peso aproximado por paquete.');
        }
        if (!preg_match('/^\d{2}:\d{2}$/', $from) || !preg_match('/^\d{2}:\d{2}$/', $to)) {
            throw new ApiException(422, 'Define la ventana de recogida.');
        }
        if ($to <= $from) {
            throw new ApiException(422, 'La hora final debe ser posterior a la inicial.');
        }

        $businessId = $account['role'] === 'admin'
            ? Response::str($body, 'businessId')
            : (string) $account['business_id'];
        $business = Business::find($businessId);
        if (!$business) {
            throw new ApiException(404, 'No encontramos el negocio de esta cuenta.');
        }

        $desc = Response::str($body, 'desc');
        if ($desc === '') {
            $desc = 'Excedente del día publicado por ' . $business['name'] . '. Producto en buen estado, disponible solo por la ventana de recogida indicada.';
        }

        $offer = Offer::create([
            'title' => $title,
            'desc' => $desc,
            'contents' => $contents,
            'original' => $original,
            'price' => $price,
            'qty' => $qty,
            'kg' => round($kg, 1),
            'from' => $from,
            'to' => $to,
            'category' => Response::str($body, 'category', 'Panadería'),
            'emoji' => Response::str($body, 'emoji', '🥐'),
            'surprise' => Response::bool($body, 'surprise', true),
        ], $business);

        Notification::add([
            'icon' => $offer['emoji'],
            'title' => 'Publicaste un nuevo paquete',
            'body' => $offer['title'] . ' · $' . number_format($offer['price'], 0, ',', '.') . ' · ' . $offer['remaining'] . ' cupos disponibles.',
            'link' => '#/mercado',
        ]);

        Response::json([
            'ok' => true,
            'offer' => $offer,
            'message' => 'Publicación creada correctamente.',
        ], 201);
    }

    public static function update(string $id): void
    {
        $account = Auth::requireRole(['business', 'admin']);
        $offer = Offer::find($id);
        if (!$offer) {
            throw new ApiException(404, 'No encontramos esa publicación.');
        }
        if ($account['role'] !== 'admin' && $offer['businessId'] !== $account['business_id']) {
            throw new ApiException(403, 'No puedes modificar una publicación de otro negocio.');
        }
        $body = Response::body();
        $active = Response::bool($body, 'active', !$offer['active']);
        Response::ok([
            'offer' => Offer::setActive($id, $active),
            'message' => $active ? 'Publicación activa.' : 'Publicación pausada.',
        ]);
    }

    public static function destroy(string $id): void
    {
        $account = Auth::requireRole(['business', 'admin']);
        $offer = Offer::find($id);
        if (!$offer) {
            throw new ApiException(404, 'No encontramos esa publicación.');
        }
        if ($account['role'] !== 'admin' && $offer['businessId'] !== $account['business_id']) {
            throw new ApiException(403, 'No puedes eliminar una publicación de otro negocio.');
        }
        Offer::delete($id);
        Response::ok(['message' => 'Publicación eliminada.']);
    }
}
