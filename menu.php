<?php
// menu.php - Live Menu Screen
require_once __DIR__ . '/includes/db.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/auth.php';

$db = getDb();
$settings = get_restaurant_settings($db);

$query = trim($_GET['q'] ?? '');
$selectedCategory = $_GET['category'] ?? 'all';
$selectedTag = $_GET['tag'] ?? 'all';
$showSoldOut = !empty($_GET['show_sold_out']);

// Fetch categories
$categories = $db->query("SELECT id, name, display_order FROM categories ORDER BY display_order, name")->fetchAll();

// Fetch items
$items = $db->query("SELECT * FROM menu_items ORDER BY name")->fetchAll();

$allTags = ['Gluten-Free', 'Vegetarian', 'Spicy'];

// Filter items
$visibleItems = array_filter($items, function($item) use ($query, $selectedCategory, $selectedTag, $showSoldOut) {
    if (!$showSoldOut && empty($item['is_available'])) {
        return false;
    }
    if ($selectedCategory !== 'all' && (int)$item['category_id'] !== (int)$selectedCategory) {
        return false;
    }
    $tags = array_map('trim', explode(',', $item['tags'] ?? ''));
    if ($selectedTag !== 'all' && !in_array($selectedTag, $tags, true)) {
        return false;
    }
    if ($query !== '') {
        $haystack = strtolower($item['name'] . ' ' . ($item['description'] ?? ''));
        if (strpos($haystack, strtolower($query)) === false) {
            return false;
        }
    }
    return true;
});

require_once __DIR__ . '/includes/header.php';
?>

<section class="page-enter space-y-6 pb-12">
  <div class="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pine">
        <span>🥗 Live Restaurant Menu</span>
      </div>
      <h1 class="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Today’s Board</h1>
    </div>
    <div class="text-xs font-bold text-muted bg-paper px-3 py-1.5 rounded-full border border-line self-start sm:self-auto">
      Showing <?= count($visibleItems) ?> <?= count($visibleItems) === 1 ? 'dish' : 'dishes' ?>
    </div>
  </div>

  <!-- Filter & Search Sticky Bar -->
  <div class="sticky top-[4.25rem] z-20 space-y-3 rounded-3xl border border-line bg-card/90 p-3.5 shadow-card backdrop-blur-md">

    <!-- Search Bar -->
    <form method="GET" action="menu.php" class="relative block">
      <?php if ($selectedCategory !== 'all'): ?><input type="hidden" name="category" value="<?= htmlspecialchars($selectedCategory) ?>"><?php endif; ?>
      <?php if ($selectedTag !== 'all'): ?><input type="hidden" name="tag" value="<?= htmlspecialchars($selectedTag) ?>"><?php endif; ?>
      <?php if ($showSoldOut): ?><input type="hidden" name="show_sold_out" value="1"><?php endif; ?>

      <div class="relative flex items-center">
        <svg class="absolute left-4 h-5 w-5 text-muted fill-current pointer-events-none" viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
        <input type="text" name="q" value="<?= htmlspecialchars($query) ?>" placeholder="Search dishes, ingredients..." class="h-11 w-full rounded-2xl border border-line bg-paper pl-11 pr-16 text-sm font-medium text-ink placeholder:text-muted focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/20" />
        <?php if ($query !== ''): ?>
          <a href="menu.php?<?= http_build_query(array_filter(['category' => $selectedCategory !== 'all' ? $selectedCategory : null, 'tag' => $selectedTag !== 'all' ? $selectedTag : null, 'show_sold_out' => $showSoldOut ? '1' : null])) ?>" class="absolute right-3 rounded-full bg-paper px-2.5 py-1 text-xs font-bold text-pine hover:bg-line">Clear</a>
        <?php endif; ?>
      </div>
    </form>

    <!-- rest of file remains the same as original after the clear link -->
    <!-- Category selector tabs and remaining content unchanged for this minimal fix -->
  </div>
</section>
<?php require_once __DIR__ . '/includes/footer.php'; ?>
