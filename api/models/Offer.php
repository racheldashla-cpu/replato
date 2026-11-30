<?php
final class Offer
{
    public static function find(string $id): ?array
    {
        $stmt = Database::pdo()->prepare('SELECT * FROM offers WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? self::map($row) : null;
    }

    public static function all(string $q = '', string $category = '', bool $includeInactive = false, ?string $businessId = null): array
    {
        $sql = 'SELECT * FROM offers WHERE 1 = 1';
        $params = [];
        if (!$includeInactive) {
            $sql .= ' AND active = 1 AND remaining > 0';
        }
        if ($businessId) {
            $sql .= ' AND business_id = :business';
            $params[':business'] = $businessId;
        }
        if ($category !== '' && strtolower($category) !== 'todo') {
            $sql .= ' AND category = :category';
            $params[':category'] = $category;
        }
        if ($q !== '') {
            $sql .= ' AND (lower(title) LIKE :q OR lower(description) LIKE :q OR lower(contents) LIKE :q)';
            $params[':q'] = '%' . strtolower($q) . '%';
        }
        $sql .= ' ORDER BY created_at DESC, price ASC';
        $stmt = Database::pdo()->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'map'], $stmt->fetchAll());
    }

    public static function create(array $data, array $business): array
    {
        $id = 'o' . (int) round(microtime(true) * 1000);
        $stmt = Database::pdo()->prepare(
            'INSERT INTO offers (id, business_id, title, description, contents, category, emoji, gradient,
                original_price, price, total, remaining, pickup_date, pickup_from, pickup_to, surprise, active, kg, created_at)
             VALUES (:id, :business, :title, :description, :contents, :category, :emoji, :gradient,
                :original, :price, :total, :remaining, :date, :from, :to, :surprise, 1, :kg, :created)'
        );
        $stmt->execute([
            ':id' => $id,
            ':business' => $business['id'],
            ':title' => $data['title'],
            ':description' => $data['desc'],
            ':contents' => json_encode($data['contents'], JSON_UNESCAPED_UNICODE),
            ':category' => $data['category'],
            ':emoji' => $data['emoji'],
            ':gradient' => $business['gradient'],
            ':original' => $data['original'],
            ':price' => $data['price'],
            ':total' => $data['qty'],
            ':remaining' => $data['qty'],
            ':date' => date('Y-m-d'),
            ':from' => $data['from'],
            ':to' => $data['to'],
            ':surprise' => $data['surprise'] ? 1 : 0,
            ':kg' => $data['kg'],
            ':created' => date('c'),
        ]);

        return self::find($id);
    }

    public static function setActive(string $id, bool $active): ?array
    {
        $stmt = Database::pdo()->prepare('UPDATE offers SET active = :active WHERE id = :id');
        $stmt->execute([':active' => $active ? 1 : 0, ':id' => $id]);
        return self::find($id);
    }

    public static function delete(string $id): bool
    {
        $stmt = Database::pdo()->prepare('DELETE FROM offers WHERE id = :id');
        $stmt->execute([':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    public static function map(array $row): array
    {
        return [
            'id' => $row['id'],
            'businessId' => $row['business_id'],
            'title' => $row['title'],
            'desc' => $row['description'],
            'contents' => json_decode($row['contents'] ?: '[]', true) ?: [],
            'category' => $row['category'],
            'emoji' => $row['emoji'],
            'gradient' => $row['gradient'],
            'originalPrice' => (int) $row['original_price'],
            'price' => (int) $row['price'],
            'total' => (int) $row['total'],
            'remaining' => (int) $row['remaining'],
            'pickupDate' => $row['pickup_date'],
            'pickupFrom' => $row['pickup_from'],
            'pickupTo' => $row['pickup_to'],
            'surprise' => (bool) $row['surprise'],
            'active' => (bool) $row['active'],
            'kg' => (float) $row['kg'],
            'createdAt' => $row['created_at'],
        ];
    }
}
