<?php
// includes/db.php - SQLite Database Connection and Initializer for MenuCraft

function getDb(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    // Prefer DB_PATH env, then /tmp on serverless (Vercel), else project root
    $dbFile = getenv('DB_PATH');
    if (!$dbFile) {
        if (getenv('VERCEL') || getenv('VERCEL_ENV')) {
            $dbFile = '/tmp/menu.db';
        } else {
            $dbFile = __DIR__ . '/../menu.db';
        }
    }

    try {
        $pdo = new PDO('sqlite:' . $dbFile, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $pdo->exec('PRAGMA foreign_keys = ON;');
        $pdo->exec('PRAGMA journal_mode = WAL;');
    } catch (PDOException $e) {
        http_response_code(500);
        echo "<!DOCTYPE html><html><head><title>MenuCraft Error</title><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head><body style=\"font-family:system-ui;padding:2rem;text-align:center;\"><h1>Kitchen is temporarily closed</h1><p>Database connection failed. Please check the server configuration or contact support.</p><p style=\"color:#666;font-size:0.9rem;\">".htmlspecialchars($e->getMessage())."</p></body></html>";
        exit;
    }

    ensureSchema($pdo);

    // Clean up old sessions (older than 30 days) occasionally (1% of requests to reduce write contention)
    if (mt_rand(1, 100) === 1) {
        try {
            $pdo->exec("DELETE FROM sessions WHERE created_at < datetime('now', '-30 days')");
        } catch (Exception $e) {
            // Ignore cleanup errors
        }
    }

    return $pdo;
}

function ensureSchema(PDO $db): void {
    static $initialized = false;
    if ($initialized) {
        return;
    }

    $db->exec("CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        restaurant_name TEXT NOT NULL,
        role TEXT DEFAULT 'guest',
        phone TEXT DEFAULT ''
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        display_order INTEGER DEFAULT 0
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS menu_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL CHECK(price >= 0),
        image_url TEXT,
        is_available INTEGER DEFAULT 1,
        tags TEXT,
        prep_time INTEGER DEFAULT 10,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS restaurant_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        restaurant_name TEXT NOT NULL DEFAULT 'Iya Bisi Kitchen',
        currency_symbol TEXT DEFAULT '₦'
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guest_name TEXT NOT NULL,
        guest_email TEXT NOT NULL,
        phone TEXT,
        note TEXT,
        items_json TEXT NOT NULL,
        total REAL NOT NULL,
        paid INTEGER DEFAULT 0,
        pay_ref TEXT,
        status TEXT DEFAULT 'New',
        view_token TEXT,
        created_at TEXT
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS staff_claim (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        user_id INTEGER NOT NULL DEFAULT 0
    )");

    // Add indexes for common query patterns
    $db->exec("CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at)");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_orders_view_token ON orders(view_token)");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id)");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)");

    // Initialize default restaurant settings if not set
    $stmt = $db->query("SELECT id FROM restaurant_settings WHERE id = 1");
    if (!$stmt->fetch()) {
        $ins = $db->prepare("INSERT INTO restaurant_settings (id, restaurant_name, currency_symbol) VALUES (1, ?, ?)");
        $ins->execute(['Iya Bisi Kitchen', '₦']);
    }

    // Initialize staff claim if not set
    $claim = $db->query("SELECT id FROM staff_claim WHERE id = 1");
    if (!$claim->fetch()) {
        $staff = $db->query("SELECT id FROM users WHERE role = 'staff' ORDER BY id LIMIT 1")->fetch();
        $staffId = $staff ? (int)$staff['id'] : 0;
        $ins = $db->prepare("INSERT INTO staff_claim (id, user_id) VALUES (1, ?)");
        $ins->execute([$staffId]);
    }

    // Seed default categories and dishes if categories table is empty
    $catCount = (int)$db->query("SELECT COUNT(*) FROM categories")->fetchColumn();
    if ($catCount === 0) {
        seedInitialMenu($db);
    }

    $initialized = true;
}

function seedInitialMenu(PDO $db): void {
    $categories = [
        ['Small Chops', 1],
        ['Soups & Swallow', 2],
        ['Rice & Mains', 3],
        ['Drinks', 4],
    ];

    $catStmt = $db->prepare("INSERT INTO categories (name, display_order) VALUES (?, ?)");
    foreach ($categories as $cat) {
        $catStmt->execute($cat);
    }

    $catMap = [];
    foreach ($db->query("SELECT id, name FROM categories")->fetchAll() as $row) {
        $catMap[$row['name']] = (int)$row['id'];
    }

    $dishes = [
        [$catMap['Small Chops'], 'Beef Suya', 'Spiced grilled beef with onion, tomato, and extra yaji.', 2500, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', 1, 'Spicy', 15],
        [$catMap['Small Chops'], 'Puff Puff', 'Soft fried dough balls, lightly sweet and warm.', 800, 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80', 1, 'Vegetarian', 10],
        [$catMap['Small Chops'], 'Asun', 'Spicy roasted goat with peppers, onions, and spices.', 3200, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', 1, 'Spicy', 20],
        [$catMap['Soups & Swallow'], 'Egusi Soup', 'Melon seed soup with assorted meat and spinach.', 3500, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', 1, '', 25],
        [$catMap['Rice & Mains'], 'Jollof Rice', 'Party-style tomato rice with chicken.', 2800, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80', 1, 'Spicy', 20],
        [$catMap['Drinks'], 'Chapman', 'Refreshing Nigerian cocktail with cucumber and bitters.', 1200, 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80', 1, '', 5],
    ];

    $dishStmt = $db->prepare("INSERT INTO menu_items (category_id, name, description, price, image_url, is_available, tags, prep_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    foreach ($dishes as $dish) {
        $dishStmt->execute($dish);
    }
}
