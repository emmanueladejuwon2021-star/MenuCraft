<?php
// includes/helpers.php - General utilities for MenuCraft

function ensure_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        // Harden session cookies for security
        $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['SERVER_PORT'] ?? 80) == 443;
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'domain' => '',
            'secure' => $secure,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function get_restaurant_settings(PDO $db): array {
    static $settings = null;
    if ($settings !== null) {
        return $settings;
    }
    $row = $db->query("SELECT restaurant_name, currency_symbol FROM restaurant_settings WHERE id = 1")->fetch();
    $settings = [
        'restaurant_name' => $row['restaurant_name'] ?? 'Iya Bisi Kitchen',
        'currency_symbol' => $row['currency_symbol'] ?? '₦',
    ];
    return $settings;
}

function money(?string $symbol, $value): string {
    $amount = is_numeric($value) ? (float)$value : 0.0;
    $symbol = $symbol ?: '₦';
    $decimals = (fmod($amount, 1.0) == 0.0) ? 0 : 2;
    return $symbol . number_format($amount, $decimals);
}

function clean_label($value, int $max = 0): string {
    // Fallback if mbstring not available
    $str = trim((string)($value ?? ''));
    // Strip any HTML tags for safety
    $str = strip_tags($str);
    if ($max > 0 && (function_exists("mb_strlen") ? mb_strlen($str) > $max : strlen($str) > $max)) {
        $str = function_exists("mb_substr") ? mb_substr($str, 0, $max) : substr($str, 0, $max);
    }
    return $str;
}

function clean_image_url(?string $url): string {
    $val = trim((string)($url ?? ''));
    if ($val === '') return '';
    if (filter_var($val, FILTER_VALIDATE_URL) && preg_match('#^https?://#i', $val)) {
        return $val;
    }
    return '';
}

function flash(string $tone, string $message): void {
    ensure_session();
    $_SESSION['flash'] = [
        'tone' => $tone,
        'text' => $message,
    ];
}

function get_flash(): ?array {
    ensure_session();
    if (!empty($_SESSION['flash'])) {
        $f = $_SESSION['flash'];
        unset($_SESSION['flash']);
        return $f;
    }
    return null;
}

// Cart (Plate) management
const PLATE_SESSION_KEY = 'menucraft_plate';

function get_cart(): array {
    ensure_session();
    return $_SESSION[PLATE_SESSION_KEY] ?? [];
}

function save_cart(array $plate): void {
    ensure_session();
    $_SESSION[PLATE_SESSION_KEY] = array_values($plate);
}

function clear_cart(): void {
    ensure_session();
    $_SESSION[PLATE_SESSION_KEY] = [];
}

function add_to_cart(array $dish): array {
    $cart = get_cart();
    $found = false;
    foreach ($cart as &$item) {
        if ((int)$item['id'] === (int)$dish['id']) {
            $item['qty'] = min(20, (int)$item['qty'] + 1);
            $found = true;
            break;
        }
    }
    unset($item);

    if (!$found) {
        $cart[] = [
            'id' => (int)$dish['id'],
            'name' => (string)$dish['name'],
            'price' => (float)$dish['price'],
            'image_url' => (string)($dish['image_url'] ?? ''),
            'qty' => 1,
        ];
    }
    save_cart($cart);
    return $cart;
}

function update_cart_qty(int $id, int $qty): array {
    $cart = get_cart();
    $updated = [];
    foreach ($cart as $item) {
        if ((int)$item['id'] === $id) {
            $safeQty = max(0, min(20, $qty));
            if ($safeQty > 0) {
                $item['qty'] = $safeQty;
                $updated[] = $item;
            }
        } else {
            $updated[] = $item;
        }
    }
    save_cart($updated);
    return $updated;
}

function cart_total(): float {
    $cart = get_cart();
    $total = 0.0;
    foreach ($cart as $item) {
        $total += (float)$item['price'] * (int)$item['qty'];
    }
    return round($total, 2);
}

function cart_count(): int {
    $cart = get_cart();
    $count = 0;
    foreach ($cart as $item) {
        $count += (int)$item['qty'];
    }
    return $count;
}

// Guest Ticket Token management
const TICKETS_SESSION_KEY = 'menucraft_tickets';

function get_tickets(): array {
    ensure_session();
    return $_SESSION[TICKETS_SESSION_KEY] ?? [];
}

function add_ticket(string $token): void {
    if (!$token) return;
    ensure_session();
    $tickets = $_SESSION[TICKETS_SESSION_KEY] ?? [];
    if (!in_array($token, $tickets, true)) {
        array_unshift($tickets, $token);
        $_SESSION[TICKETS_SESSION_KEY] = array_slice($tickets, 0, 20);
    }
}

function is_ajax(): bool {
    return (!empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest')
        || (isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false);
}

function json_response(array $data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

function csrf_token(): string {
    ensure_session();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function csrf_field(): string {
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars(csrf_token()) . '">';
}

function require_csrf(): void {
    if (!verify_csrf()) {
        http_response_code(403);
        if (is_ajax()) {
            json_response(['ok' => false, 'message' => 'Invalid or missing security token. Please refresh and try again.'], 403);
        }
        flash('error', 'Security check failed. Please try again.');
        header('Location: ' . ($_SERVER['HTTP_REFERER'] ?? 'index.php'));
        exit;
    }
}

function verify_csrf(): bool {
    ensure_session();
    $submitted = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    return !empty($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $submitted);
}

function base_url(): string {
    $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https" : "http";
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scriptDir = dirname($_SERVER['SCRIPT_NAME'] ?? '');
    $scriptDir = rtrim(str_replace('\\', '/', $scriptDir), '/');
    return "$protocol://$host$scriptDir";
}

/**
 * Refresh prices and availability in the session cart from the live menu.
 * Removes sold-out items and updates prices so the plate always shows current values.
 */
function sync_cart_with_menu(PDO $db): array {
    $cart = get_cart();
    if (empty($cart)) {
        return $cart;
    }

    $ids = array_unique(array_map(fn($item) => (int)$item['id'], $cart));
    if (empty($ids)) {
        return $cart;
    }

    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $db->prepare("SELECT id, name, price, is_available, image_url FROM menu_items WHERE id IN ($placeholders)");
    $stmt->execute($ids);
    $rows = $stmt->fetchAll();

    $byId = [];
    foreach ($rows as $row) {
        $byId[(int)$row['id']] = $row;
    }

    $updated = [];
    $removed = [];
    foreach ($cart as $item) {
        $id = (int)$item['id'];
        if (!isset($byId[$id]) || empty($byId[$id]['is_available'])) {
            $removed[] = $item['name'] ?? 'a dish';
            continue;
        }
        $row = $byId[$id];
        $item['name'] = $row['name'];
        $item['price'] = (float)$row['price'];
        $item['image_url'] = $row['image_url'] ?? '';
        $updated[] = $item;
    }

    if (!empty($removed)) {
        $names = implode(', ', array_slice($removed, 0, 3));
        if (count($removed) > 3) $names .= ' and others';
        flash('error', "Removed from plate (sold out or unavailable): {$names}");
    }

    save_cart($updated);
    return $updated;
}


/**
 * Simple session-based rate limiter for sensitive actions like order submission.
 * Returns true if allowed, false if rate limited.
 */
function check_rate_limit(string $key, int $maxAttempts = 5, int $windowSeconds = 600): bool {
    ensure_session();
    $now = time();
    $attempts = $_SESSION['rate_limit'][$key] ?? [];
    // Clean old attempts
    $attempts = array_filter($attempts, fn($ts) => ($now - $ts) < $windowSeconds);
    if (count($attempts) >= $maxAttempts) {
        return false;
    }
    $attempts[] = $now;
    $_SESSION['rate_limit'][$key] = $attempts;
    return true;
}
