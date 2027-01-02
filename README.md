# MenuCraft

Real-time digital restaurant menu and price manager. Guests browse the live menu, add dishes to their plate, and send orders to the kitchen. Staff manage dishes, stock, and the order board.

Works on Vercel (with the included `vercel.json`) and any PHP 8.2+ host with SQLite.

## Features

- Live digital menu with categories, search, and dietary tags
- Guest plate (cart) with real-time add/update via AJAX
- Table/counter ordering — no online payment required
- Kitchen order board with status progression (New → Cooking → Ready → Served)
- Staff dish & category manager
- Dark / light theme with system preference + persistence
- Mobile-first responsive UI with bottom navigation
- SQLite database (auto-seeded on first run)
- Guest and kitchen staff accounts

## Quick Start (local)

```bash
git clone https://github.com/emmanueladejuwon2021-star/MenuCraft.git
cd MenuCraft
php -S localhost:8000
```

Open http://localhost:8000

The SQLite database (`menu.db`) is created automatically on first request and seeded with sample Nigerian dishes.

## Deploy to Vercel

1. Connect the repository to Vercel.
2. The included `vercel.json` uses `vercel-php` for PHP files and serves assets statically.
3. Database is written to `/tmp` on Vercel (ephemeral — suitable for demos; use a persistent volume or external DB for production).

## Environment

| Variable   | Description                          | Default                  |
|------------|--------------------------------------|--------------------------|
| `DB_PATH`  | Absolute path to the SQLite file     | `menu.db` (or `/tmp/menu.db` on Vercel) |

## Kitchen Access

First staff account can be created at `/iyabisi/kitchenlock/`. Subsequent staff accounts must be created by an existing staff member.

## Tech Stack

- PHP 8.2+ (PDO SQLite)
- Tailwind CSS (CDN + custom theme variables)
- Vanilla JS for interactions
- No build step required

## License

MIT
