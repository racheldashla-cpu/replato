<?php
final class Notification
{
    public static function all(): array
    {
        $rows = Database::pdo()->query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 30')->fetchAll();
        return array_map([self::class, 'map'], $rows);
    }

    public static function add(array $data): array
    {
        $id = 'n' . (int) round(microtime(true) * 1000) . random_int(10, 99);
        $stmt = Database::pdo()->prepare(
            'INSERT INTO notifications (id, icon, title, body, link, read, created_at)
             VALUES (:id, :icon, :title, :body, :link, 0, :created)'
        );
        $stmt->execute([
            ':id' => $id,
            ':icon' => $data['icon'] ?? '🔔',
            ':title' => $data['title'] ?? 'Novedad en REPLATO',
            ':body' => $data['body'] ?? '',
            ':link' => $data['link'] ?? '#/mercado',
            ':created' => date('c'),
        ]);
        return self::map([
            'id' => $id,
            'icon' => $data['icon'] ?? '🔔',
            'title' => $data['title'] ?? 'Novedad en REPLATO',
            'body' => $data['body'] ?? '',
            'link' => $data['link'] ?? '#/mercado',
            'read' => 0,
            'created_at' => date('c'),
        ]);
    }

    public static function map(array $row): array
    {
        return [
            'id' => $row['id'],
            'icon' => $row['icon'],
            'title' => $row['title'],
            'body' => $row['body'],
            'link' => $row['link'],
            'read' => (bool) $row['read'],
            'createdAt' => $row['created_at'],
        ];
    }
}
