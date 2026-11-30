<?php
final class Impact
{
    /** Totales que alimentan el dashboard de impacto. */
    public static function summary(): array
    {
        $pdo = Database::pdo();

        $orders = $pdo->query(
            "SELECT COALESCE(SUM(kg), 0) AS kg, COUNT(*) AS orders, COALESCE(SUM(saved), 0) AS saved
             FROM orders WHERE status != 'cancelled'"
        )->fetch();

        $donations = $pdo->query(
            'SELECT COALESCE(SUM(kg), 0) AS kg, COUNT(*) AS count FROM donations'
        )->fetch();

        $businesses = (int) $pdo->query('SELECT COUNT(*) FROM businesses')->fetchColumn();
        $offers = (int) $pdo->query('SELECT COUNT(*) FROM offers WHERE active = 1')->fetchColumn();
        $delivered = (int) $pdo->query('SELECT COUNT(*) FROM donations WHERE stage >= 3')->fetchColumn();

        $kg = (float) $orders['kg'] + (float) $donations['kg'];

        return [
            'kg' => round($kg, 1),
            'meals' => (int) round($kg * 2.4),
            'co2' => round($kg * 2.5, 1),
            'water' => (int) round($kg * 1.8),
            'orders' => (int) $orders['orders'],
            'saved' => (int) $orders['saved'],
            'donationsKg' => (float) $donations['kg'],
            'donations' => (int) $donations['count'],
            'deliveredDonations' => $delivered,
            'businesses' => $businesses,
            'activeOffers' => $offers,
        ];
    }
}
