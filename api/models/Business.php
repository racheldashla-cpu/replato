<?php
final class Business
{
    public static function all(): array
    {
        $rows = Database::pdo()->query('SELECT * FROM businesses ORDER BY name')->fetchAll();
        return array_map([self::class, 'map'], $rows);
    }

    public static function find(string $id): ?array
    {
        $stmt = Database::pdo()->prepare('SELECT * FROM businesses WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? self::map($row) : null;
    }

    public static function map(array $row): array
    {
        return [
            'id' => $row['id'],
            'name' => $row['name'],
            'category' => $row['category'],
            'emoji' => $row['emoji'],
            'rating' => (float) $row['rating'],
            'address' => $row['address'],
            'phone' => $row['phone'],
            'gradient' => $row['gradient'],
            'verified' => (bool) $row['verified'],
            'plan' => $row['plan'],
            'since' => (int) $row['since'],
            'description' => $row['description'],
        ];
    }
}
