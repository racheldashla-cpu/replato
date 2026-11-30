<?php
final class Donation
{
    public static function requests(): array
    {
        $rows = Database::pdo()->query('SELECT * FROM donation_requests ORDER BY urgent DESC, id')->fetchAll();
        return array_map([self::class, 'mapRequest'], $rows);
    }

    public static function all(): array
    {
        $rows = Database::pdo()->query('SELECT * FROM donations ORDER BY created_at DESC')->fetchAll();
        return array_map([self::class, 'map'], $rows);
    }

    public static function find(string $id): ?array
    {
        $stmt = Database::pdo()->prepare('SELECT * FROM donations WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? self::map($row) : null;
    }

    public static function create(array $body, array $account): array
    {
        if (!in_array($account['role'], ['business', 'admin'], true)) {
            throw new ApiException(403, 'Solo los negocios pueden registrar donaciones.');
        }

        $requestId = trim((string) ($body['requestId'] ?? ''));
        $businessId = $account['role'] === 'admin'
            ? trim((string) ($body['businessId'] ?? $account['business_id'] ?? ''))
            : $account['business_id'];
        $kg = (float) ($body['kg'] ?? 0);
        $items = trim((string) ($body['items'] ?? ''));

        $conservation = $body['conservation'] ?? [];
        $allChecked = !empty($conservation['cold']) && !empty($conservation['sealed']) && !empty($conservation['dated']);
        if (!$allChecked) {
            throw new ApiException(422, 'Confirma los tres controles de conservación antes de donar.');
        }
        if ($kg < 1 || $kg > 100) {
            throw new ApiException(422, 'La donación debe estar entre 1 y 100 kg.');
        }
        if (mb_strlen($items) < 3) {
            throw new ApiException(422, 'Describe los alimentos que vas a donar.');
        }

        $stmt = Database::pdo()->prepare('SELECT * FROM donation_requests WHERE id = :id');
        $stmt->execute([':id' => $requestId]);
        $request = $stmt->fetch();
        if (!$request) {
            throw new ApiException(404, 'La solicitud de donación ya no está disponible.');
        }

        $business = Business::find($businessId);
        if (!$business) {
            throw new ApiException(404, 'No encontramos el negocio que dona.');
        }

        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            do {
                $code = 'DON-' . random_int(1000, 9999);
                $check = $pdo->prepare('SELECT 1 FROM donations WHERE code = :code');
                $check->execute([':code' => $code]);
            } while ($check->fetchColumn());

            $id = 'd' . (int) round(microtime(true) * 1000) . random_int(10, 99);
            $payload = [
                'id' => $id,
                'business_id' => $business['id'],
                'business_name' => $business['name'],
                'code' => $code,
                'conservation' => json_encode(['cold' => true, 'sealed' => true, 'dated' => true]),
                'created_at' => date('c'),
                'items' => $items,
                'kg' => $kg,
                'org_id' => $request['id'],
                'org_name' => $request['org'],
                'stage' => 0,
                'request_id' => $request['id'],
            ];
            $stmt = $pdo->prepare(
                'INSERT INTO donations (id, business_id, business_name, code, conservation, created_at, items, kg, org_id, org_name, stage, request_id)
                 VALUES (:id, :business_id, :business_name, :code, :conservation, :created_at, :items, :kg, :org_id, :org_name, :stage, :request_id)'
            );
            $stmt->execute($payload);

            $stmt = $pdo->prepare(
                'UPDATE donation_requests SET pledged = min(kg, pledged + :kg) WHERE id = :id'
            );
            $stmt->execute([':kg' => (int) round($kg), ':id' => $requestId]);

            Notification::add([
                'icon' => '🤝',
                'title' => 'Donación registrada',
                'body' => $business['name'] . ' donó ' . $kg . ' kg a ' . $request['org'] . '. Código ' . $code . '.',
                'link' => '#/donaciones',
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

    public static function advance(string $id, array $account): array
    {
        if (!in_array($account['role'], ['business', 'admin', 'nonprofit'], true)) {
            throw new ApiException(403, 'Tu rol no puede actualizar entregas.');
        }
        $donation = self::find($id);
        if (!$donation) {
            throw new ApiException(404, 'No encontramos esa donación.');
        }
        if ($donation['stage'] >= 3) {
            throw new ApiException(409, 'La entrega ya está completa.');
        }
        $stage = $donation['stage'] + 1;
        $stmt = Database::pdo()->prepare('UPDATE donations SET stage = :stage WHERE id = :id');
        $stmt->execute([':stage' => $stage, ':id' => $id]);

        if ($stage === 3) {
            Notification::add([
                'icon' => '📦',
                'title' => 'Donación entregada',
                'body' => $donation['kg'] . ' kg llegaron a ' . $donation['orgName'] . '. La trazabilidad está completa.',
                'link' => '#/impacto',
            ]);
        }

        return self::find($id);
    }

    public static function map(array $row): array
    {
        return [
            'id' => $row['id'],
            'businessId' => $row['business_id'],
            'businessName' => $row['business_name'],
            'code' => $row['code'],
            'conservation' => json_decode($row['conservation'] ?: '{}', true) ?: [],
            'createdAt' => $row['created_at'],
            'items' => $row['items'],
            'kg' => (float) $row['kg'],
            'orgId' => $row['org_id'],
            'orgName' => $row['org_name'],
            'stage' => (int) $row['stage'],
        ];
    }

    public static function mapRequest(array $row): array
    {
        return [
            'id' => $row['id'],
            'org' => $row['org'],
            'emoji' => $row['emoji'],
            'need' => $row['need'],
            'desc' => $row['description'],
            'kg' => (int) $row['kg'],
            'pledged' => (int) $row['pledged'],
            'people' => (int) $row['people'],
            'deadline' => $row['deadline'],
            'urgent' => (bool) $row['urgent'],
            'verified' => (bool) $row['verified'],
        ];
    }
}
