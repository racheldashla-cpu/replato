<?php
final class Order
{
    public static function find(string $id): ?array
    {
        $stmt = Database::pdo()->prepare('SELECT * FROM orders WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? self::map($row) : null;
    }

    public static function forAccount(array $account): array
    {
        if ($account['role'] === 'admin') {
            $stmt = Database::pdo()->query('SELECT * FROM orders ORDER BY created_at DESC');
        } elseif ($account['role'] === 'business' && !empty($account['business_id'])) {
            $stmt = Database::pdo()->prepare('SELECT * FROM orders WHERE business_id = :b ORDER BY created_at DESC');
            $stmt->execute([':b' => $account['business_id']]);
        } else {
            $stmt = Database::pdo()->prepare('SELECT * FROM orders WHERE account_id = :a ORDER BY created_at DESC');
            $stmt->execute([':a' => $account['id']]);
        }
        return array_map([self::class, 'map'], $stmt->fetchAll());
    }

    public static function create(array $body, array $account): array
    {
        $offerId = trim((string) ($body['offerId'] ?? ''));
        $qty = (int) ($body['qty'] ?? 0);
        $name = trim((string) ($body['name'] ?? $account['name']));
        $method = trim((string) ($body['method'] ?? 'Nequi'));

        if ($qty < 1 || $qty > 5) {
            throw new ApiException(422, 'Puedes reservar entre 1 y 5 paquetes.');
        }
        if (mb_strlen($name) < 2) {
            throw new ApiException(422, 'Escribe el nombre de quien recogerá el pedido.');
        }

        $offer = Offer::find($offerId);
        if (!$offer) {
            throw new ApiException(404, 'El paquete ya no existe.');
        }
        if (!$offer['active'] || $offer['remaining'] < $qty) {
            throw new ApiException(409, 'Cupos insuficientes. Alguien acaba de reservar este paquete.');
        }

        $business = Business::find($offer['businessId']);
        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'UPDATE offers SET remaining = remaining - :qty
                 WHERE id = :id AND active = 1 AND remaining >= :qty'
            );
            $stmt->execute([':qty' => $qty, ':id' => $offerId]);
            if ($stmt->rowCount() === 0) {
                throw new ApiException(409, 'Cupos insuficientes. Alguien acaba de reservar este paquete.');
            }

            do {
                $code = 'RPL-' . random_int(1000, 9999);
                $check = $pdo->prepare('SELECT 1 FROM orders WHERE code = :code');
                $check->execute([':code' => $code]);
            } while ($check->fetchColumn());

            $id = 'ord' . (int) round(microtime(true) * 1000) . random_int(10, 99);
            $order = [
                'id' => $id,
                'code' => $code,
                'offer_id' => $offerId,
                'business_id' => $offer['businessId'],
                'business_name' => $business ? $business['name'] : 'Negocio aliado',
                'title' => $offer['title'],
                'emoji' => $offer['emoji'],
                'qty' => $qty,
                'unit_price' => $offer['price'],
                'original_unit_price' => $offer['originalPrice'],
                'total' => $offer['price'] * $qty,
                'saved' => ($offer['originalPrice'] - $offer['price']) * $qty,
                'kg' => round($offer['kg'] * $qty, 1),
                'method' => $method,
                'customer' => $name,
                'account_id' => $account['id'],
                'mine' => 1,
                'status' => 'reserved',
                'created_at' => date('c'),
                'picked_at' => null,
            ];

            $stmt = $pdo->prepare(
                'INSERT INTO orders (id, code, offer_id, business_id, business_name, title, emoji, qty, unit_price,
                    original_unit_price, total, saved, kg, method, customer, account_id, mine, status, created_at, picked_at)
                 VALUES (:id, :code, :offer_id, :business_id, :business_name, :title, :emoji, :qty, :unit_price,
                    :original_unit_price, :total, :saved, :kg, :method, :customer, :account_id, :mine, :status, :created_at, :picked_at)'
            );
            $stmt->execute([
                ':id' => $order['id'],
                ':code' => $order['code'],
                ':offer_id' => $order['offer_id'],
                ':business_id' => $order['business_id'],
                ':business_name' => $order['business_name'],
                ':title' => $order['title'],
                ':emoji' => $order['emoji'],
                ':qty' => $order['qty'],
                ':unit_price' => $order['unit_price'],
                ':original_unit_price' => $order['original_unit_price'],
                ':total' => $order['total'],
                ':saved' => $order['saved'],
                ':kg' => $order['kg'],
                ':method' => $order['method'],
                ':customer' => $order['customer'],
                ':account_id' => $order['account_id'],
                ':mine' => 1,
                ':status' => 'reserved',
                ':created_at' => $order['created_at'],
                ':picked_at' => null,
            ]);

            Notification::add([
                'icon' => '✅',
                'title' => 'Reserva confirmada',
                'body' => $offer['title'] . ' · ' . $offer['pickupDate'] . ' de ' . $offer['pickupFrom'] . ' a ' . $offer['pickupTo'] . '. Tu código es ' . $code . '.',
                'link' => '#/pedidos',
            ]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        return self::find($id);
    }

    public static function updateStatus(string $id, string $status, array $account): array
    {
        if (!in_array($status, ['picked', 'cancelled'], true)) {
            throw new ApiException(422, 'Estado no permitido. Usa picked o cancelled.');
        }

        $order = self::find($id);
        if (!$order) {
            throw new ApiException(404, 'No encontramos ese pedido.');
        }

        $ownsOrder = $order['accountId'] === $account['id'];
        $ownsBusiness = $account['role'] === 'business' && $account['business_id'] === $order['businessId'];
        if ($account['role'] !== 'admin' && !$ownsOrder && !$ownsBusiness) {
            throw new ApiException(403, 'No puedes modificar un pedido de otra cuenta.');
        }
        if ($order['status'] !== 'reserved') {
            throw new ApiException(409, 'Este pedido ya fue ' . ($order['status'] === 'picked' ? 'recogido' : 'cancelado') . '.');
        }

        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            if ($status === 'cancelled') {
                $stmt = $pdo->prepare('UPDATE offers SET remaining = remaining + :qty WHERE id = :id');
                $stmt->execute([':qty' => $order['qty'], ':id' => $order['offerId']]);
                $stmt = $pdo->prepare("UPDATE orders SET status = 'cancelled', picked_at = NULL WHERE id = :id");
            } else {
                $stmt = $pdo->prepare("UPDATE orders SET status = 'picked', picked_at = :now WHERE id = :id");
                $stmt->execute([':now' => date('c'), ':id' => $id]);
            }
            if ($status === 'cancelled') {
                $stmt->execute([':id' => $id]);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        return self::find($id);
    }

    public static function map(array $row): array
    {
        return [
            'id' => $row['id'],
            'code' => $row['code'],
            'offerId' => $row['offer_id'],
            'businessId' => $row['business_id'],
            'businessName' => $row['business_name'],
            'title' => $row['title'],
            'emoji' => $row['emoji'],
            'qty' => (int) $row['qty'],
            'unitPrice' => (int) $row['unit_price'],
            'originalUnitPrice' => (int) $row['original_unit_price'],
            'total' => (int) $row['total'],
            'saved' => (int) $row['saved'],
            'kg' => (float) $row['kg'],
            'method' => $row['method'],
            'customer' => $row['customer'],
            'accountId' => $row['account_id'],
            'mine' => (bool) $row['mine'],
            'status' => $row['status'],
            'createdAt' => $row['created_at'],
            'pickedAt' => $row['picked_at'],
        ];
    }
}
