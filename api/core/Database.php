<?php
/**
 * Conexión SQLite + esquema + datos iniciales de la demo.
 *
 * El archivo se crea solo la primera vez. Para reiniciar la base:
 *   - borra api/data/replato.sqlite, o
 *   - abre la app con ?reset=1 (solo reinicia localStorage, no la base).
 *
 * También se puede apuntar a otra ruta con la variable de entorno REPLATO_DB.
 */
final class Database
{
    private static ?PDO $pdo = null;

    public static function pdo(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }

        $path = getenv('REPLATO_DB') ?: (__DIR__ . '/../data/replato.sqlite');
        $dir = dirname($path);
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }

        $pdo = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec('PRAGMA journal_mode = WAL');

        self::$pdo = $pdo;
        self::migrate($pdo);
        self::seed($pdo);

        return self::$pdo;
    }

    private static function migrate(PDO $pdo): void
    {
        $pdo->exec(<<<SQL
CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '🙋',
    subtitle TEXT,
    description TEXT,
    business_id TEXT,
    org_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    account_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS businesses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT,
    emoji TEXT,
    rating REAL DEFAULT 0,
    address TEXT,
    phone TEXT,
    gradient TEXT,
    verified INTEGER DEFAULT 0,
    plan TEXT,
    since INTEGER,
    description TEXT
);

CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    contents TEXT NOT NULL,
    category TEXT,
    emoji TEXT,
    gradient TEXT,
    original_price INTEGER NOT NULL,
    price INTEGER NOT NULL,
    total INTEGER NOT NULL,
    remaining INTEGER NOT NULL,
    pickup_date TEXT,
    pickup_from TEXT,
    pickup_to TEXT,
    surprise INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1,
    kg REAL NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    offer_id TEXT NOT NULL,
    business_id TEXT NOT NULL,
    business_name TEXT,
    title TEXT,
    emoji TEXT,
    qty INTEGER NOT NULL,
    unit_price INTEGER NOT NULL,
    original_unit_price INTEGER,
    total INTEGER NOT NULL,
    saved INTEGER DEFAULT 0,
    kg REAL DEFAULT 0,
    method TEXT,
    customer TEXT NOT NULL,
    account_id TEXT,
    mine INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'reserved',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    picked_at TEXT,
    FOREIGN KEY (offer_id) REFERENCES offers(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS donation_requests (
    id TEXT PRIMARY KEY,
    org TEXT NOT NULL,
    emoji TEXT,
    need TEXT,
    description TEXT,
    kg INTEGER DEFAULT 0,
    pledged INTEGER DEFAULT 0,
    people INTEGER DEFAULT 0,
    deadline TEXT,
    urgent INTEGER DEFAULT 0,
    verified INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS donations (
    id TEXT PRIMARY KEY,
    business_id TEXT,
    business_name TEXT,
    code TEXT NOT NULL UNIQUE,
    conservation TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    items TEXT,
    kg REAL NOT NULL,
    org_id TEXT,
    org_name TEXT,
    stage INTEGER DEFAULT 1,
    request_id TEXT,
    FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    icon TEXT,
    title TEXT NOT NULL,
    body TEXT,
    link TEXT,
    read INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_offers_business ON offers(business_id);
CREATE INDEX IF NOT EXISTS idx_offers_active ON offers(active, remaining);
CREATE INDEX IF NOT EXISTS idx_orders_account ON orders(account_id);
CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business_id);
CREATE INDEX IF NOT EXISTS idx_sessions_account ON sessions(account_id);
SQL);
    }

    private static function seed(PDO $pdo): void
    {
        $count = (int) $pdo->query('SELECT COUNT(*) FROM accounts')->fetchColumn();
        if ($count > 0) {
            return;
        }

        $seedFile = __DIR__ . '/../data/seed.json';
        if (!is_file($seedFile)) {
            return; // La API arranca vacía; publica datos desde el panel.
        }

        $seed = json_decode((string) file_get_contents($seedFile), true);
        if (!is_array($seed)) {
            throw new RuntimeException('El archivo api/data/seed.json no contiene JSON válido.');
        }

        $pdo->beginTransaction();
        try {
            foreach (($seed['businesses'] ?? []) as $b) {
                $stmt = $pdo->prepare(
                    'INSERT INTO businesses (id, name, category, emoji, rating, address, phone, gradient, verified, plan, since, description)
                     VALUES (:id, :name, :category, :emoji, :rating, :address, :phone, :gradient, :verified, :plan, :since, :description)'
                );
                $stmt->execute([
                    ':id' => $b['id'],
                    ':name' => $b['name'],
                    ':category' => $b['category'] ?? '',
                    ':emoji' => $b['emoji'] ?? '🏪',
                    ':rating' => $b['rating'] ?? 0,
                    ':address' => $b['address'] ?? '',
                    ':phone' => $b['phone'] ?? '',
                    ':gradient' => $b['gradient'] ?? 'green',
                    ':verified' => !empty($b['verified']) ? 1 : 0,
                    ':plan' => $b['plan'] ?? 'Básico',
                    ':since' => $b['since'] ?? null,
                    ':description' => $b['description'] ?? '',
                ]);
            }

            foreach (($seed['accounts'] ?? []) as $a) {
                $stmt = $pdo->prepare(
                    'INSERT INTO accounts (id, role, name, email, password_hash, emoji, subtitle, description, business_id, org_id)
                     VALUES (:id, :role, :name, :email, :hash, :emoji, :subtitle, :description, :business_id, :org_id)'
                );
                $stmt->execute([
                    ':id' => $a['id'],
                    ':role' => $a['role'],
                    ':name' => $a['name'],
                    ':email' => strtolower($a['email']),
                    ':hash' => password_hash($a['password'] ?? 'replato123', PASSWORD_DEFAULT),
                    ':emoji' => $a['emoji'] ?? '🙋',
                    ':subtitle' => $a['subtitle'] ?? '',
                    ':description' => $a['description'] ?? '',
                    ':business_id' => $a['businessId'] ?? null,
                    ':org_id' => $a['orgId'] ?? null,
                ]);
            }

            foreach (($seed['offers'] ?? []) as $o) {
                $stmt = $pdo->prepare(
                    'INSERT INTO offers (id, business_id, title, description, contents, category, emoji, gradient,
                        original_price, price, total, remaining, pickup_date, pickup_from, pickup_to, surprise, active, kg, created_at)
                     VALUES (:id, :business_id, :title, :description, :contents, :category, :emoji, :gradient,
                        :original_price, :price, :total, :remaining, :pickup_date, :pickup_from, :pickup_to, :surprise, :active, :kg, :created_at)'
                );
                $stmt->execute([
                    ':id' => $o['id'],
                    ':business_id' => $o['businessId'],
                    ':title' => $o['title'],
                    ':description' => $o['desc'] ?? '',
                    ':contents' => json_encode($o['contents'] ?? [], JSON_UNESCAPED_UNICODE),
                    ':category' => $o['category'] ?? '',
                    ':emoji' => $o['emoji'] ?? '🥐',
                    ':gradient' => $o['gradient'] ?? 'amber',
                    ':original_price' => (int) ($o['originalPrice'] ?? 0),
                    ':price' => (int) ($o['price'] ?? 0),
                    ':total' => (int) ($o['total'] ?? 0),
                    ':remaining' => (int) ($o['remaining'] ?? 0),
                    ':pickup_date' => $o['pickupDate'] ?? date('Y-m-d'),
                    ':pickup_from' => $o['pickupFrom'] ?? '18:00',
                    ':pickup_to' => $o['pickupTo'] ?? '20:00',
                    ':surprise' => !empty($o['surprise']) ? 1 : 0,
                    ':active' => !empty($o['active']) ? 1 : 0,
                    ':kg' => $o['kg'] ?? 1,
                    ':created_at' => $o['createdAt'] ?? date('c'),
                ]);
            }

            foreach (($seed['orders'] ?? []) as $o) {
                $stmt = $pdo->prepare(
                    'INSERT INTO orders (id, code, offer_id, business_id, business_name, title, emoji, qty, unit_price,
                        original_unit_price, total, saved, kg, method, customer, account_id, mine, status, created_at, picked_at)
                     VALUES (:id, :code, :offer_id, :business_id, :business_name, :title, :emoji, :qty, :unit_price,
                        :original_unit_price, :total, :saved, :kg, :method, :customer, :account_id, :mine, :status, :created_at, :picked_at)'
                );
                $stmt->execute([
                    ':id' => $o['id'],
                    ':code' => $o['code'],
                    ':offer_id' => $o['offerId'],
                    ':business_id' => $o['businessId'],
                    ':business_name' => $o['businessName'] ?? '',
                    ':title' => $o['title'] ?? '',
                    ':emoji' => $o['emoji'] ?? '📦',
                    ':qty' => (int) ($o['qty'] ?? 1),
                    ':unit_price' => (int) ($o['unitPrice'] ?? 0),
                    ':original_unit_price' => (int) ($o['originalUnitPrice'] ?? 0),
                    ':total' => (int) ($o['total'] ?? 0),
                    ':saved' => (int) ($o['saved'] ?? 0),
                    ':kg' => $o['kg'] ?? 0,
                    ':method' => $o['method'] ?? 'Nequi',
                    ':customer' => $o['customer'] ?? 'Cliente REPLATO',
                    ':account_id' => !empty($o['mine']) ? 'u-client' : null,
                    ':mine' => !empty($o['mine']) ? 1 : 0,
                    ':status' => $o['status'] ?? 'reserved',
                    ':created_at' => $o['createdAt'] ?? date('c'),
                    ':picked_at' => $o['pickedAt'] ?? null,
                ]);
            }

            foreach (($seed['requests'] ?? []) as $r) {
                $stmt = $pdo->prepare(
                    'INSERT INTO donation_requests (id, org, emoji, need, description, kg, pledged, people, deadline, urgent, verified)
                     VALUES (:id, :org, :emoji, :need, :description, :kg, :pledged, :people, :deadline, :urgent, :verified)'
                );
                $stmt->execute([
                    ':id' => $r['id'],
                    ':org' => $r['org'],
                    ':emoji' => $r['emoji'] ?? '🥫',
                    ':need' => $r['need'] ?? '',
                    ':description' => $r['desc'] ?? '',
                    ':kg' => (int) ($r['kg'] ?? 0),
                    ':pledged' => (int) ($r['pledged'] ?? 0),
                    ':people' => (int) ($r['people'] ?? 0),
                    ':deadline' => $r['deadline'] ?? '',
                    ':urgent' => !empty($r['urgent']) ? 1 : 0,
                    ':verified' => !empty($r['verified']) ? 1 : 0,
                ]);
            }

            foreach (($seed['donations'] ?? []) as $d) {
                $stmt = $pdo->prepare(
                    'INSERT INTO donations (id, business_id, business_name, code, conservation, created_at, items, kg, org_id, org_name, stage)
                     VALUES (:id, :business_id, :business_name, :code, :conservation, :created_at, :items, :kg, :org_id, :org_name, :stage)'
                );
                $stmt->execute([
                    ':id' => $d['id'],
                    ':business_id' => $d['businessId'] ?? null,
                    ':business_name' => $d['businessName'] ?? '',
                    ':code' => $d['code'],
                    ':conservation' => json_encode($d['conservation'] ?? [], JSON_UNESCAPED_UNICODE),
                    ':created_at' => $d['createdAt'] ?? date('c'),
                    ':items' => $d['items'] ?? '',
                    ':kg' => $d['kg'] ?? 0,
                    ':org_id' => $d['orgId'] ?? null,
                    ':org_name' => $d['orgName'] ?? '',
                    ':stage' => (int) ($d['stage'] ?? 1),
                ]);
            }

            foreach (($seed['notifications'] ?? []) as $n) {
                $stmt = $pdo->prepare(
                    'INSERT INTO notifications (id, icon, title, body, link, read, created_at)
                     VALUES (:id, :icon, :title, :body, :link, :read, :created_at)'
                );
                $stmt->execute([
                    ':id' => $n['id'],
                    ':icon' => $n['icon'] ?? '🔔',
                    ':title' => $n['title'],
                    ':body' => $n['body'] ?? '',
                    ':link' => $n['link'] ?? '#/',
                    ':read' => !empty($n['read']) ? 1 : 0,
                    ':created_at' => $n['createdAt'] ?? date('c'),
                ]);
            }

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }
}
