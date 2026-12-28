# MenuCraft (PHP Edition)

> **Note:** This is a PHP + SQLite application. It requires a PHP host (Vercel, Render, VPS, etc.). GitHub Pages cannot run the backend PHP/SQLite. Use Vercel or similar for the full app.

A digital restaurant live menu, ordering system, and kitchen management application built in PHP and SQLite.

Kitchen staff can mark dishes sold out, managers can change prices in bulk, and guests can open the live menu from a table QR code.

---

## 🍽 Features

1. **Today's Board & Live Menu (`index.php` / `menu.php`)**
   - Guest view with instant search, category filtering, diet tags (Gluten-Free, Vegetarian, Spicy), and stock badges.
   - Add dishes directly to plate (cart).

2. **Guest Plate & Checkout (`plate.php` / `pay.php`)**
   - Increment or decrement portion quantities (up to 20).
   - Checkout with table/pickup note — no credit card needed (counter payment).
   - Authoritative pricing calculated on the server to prevent tamper.

3. **My Orders (`my-orders.php`)**
   - Real-time order tracking: *Sent to the kitchen* (New) → *On the fire* (Cooking) → *Ready to pick up* (Ready) → *Served*.
   - Ticket reference search.

4. **Dish Manager (`dishes.php`)**
   - Add, edit, and remove dishes with photo links, prep time, price, tags, and descriptions.
   - Create and delete categories.

5. **Stock Toggle (`stock.php`)**
   - Big, tactile on/off switches designed for kitchen tablets to quickly mark dishes sold out or in stock.

6. **Quick Pricing (`pricing.php`)**
   - Bulk adjust dish prices for an entire category by percentage (+10%, -5%) or fixed amount (+₦500, -₦200).
   - Live preview before applying with automatic zero-floor protection.

7. **QR Code & Share (`share.php`)**
   - Generates scannable QR code linking to the live menu.
   - Download QR code image as PNG.
   - Copy guest menu link.
   - Copy hidden kitchen door link.
   - Manage restaurant name and currency symbol (₦, $, €, £, etc.).

---

## 🔐 Guest Site and Kitchen Door

- **Guests** only see Home, Menu, Plate, Orders, and Account.
- **Kitchen staff** access the secret kitchen entrance:

```
http://localhost:8000/iyabisi/kitchenlock/
```

- **Bookmark that link** on the kitchen tablet. Do not print it on guest QR codes.
- The first account registered through the kitchen door automatically claims the **staff** role.
- Later staff accounts must be created by someone already signed in as staff.

---

## 🚀 Getting Started

### Prerequisites

- PHP 8.1 or higher with PDO SQLite extension enabled (`pdo_sqlite`).

### Running Locally

Clone the repository and start PHP's built-in development server from the project root:

```bash
php -S localhost:8000
```

Open your browser and visit:
- **Guest Menu:** [http://localhost:8000](http://localhost:8000)
- **Kitchen Entrance:** [http://localhost:8000/iyabisi/kitchenlock/](http://localhost:8000/iyabisi/kitchenlock/)

The database (`menu.db`) will be automatically created and seeded with sample dishes (Beef Suya, Puff Puff, Asun, Egusi, Jollof Rice, Chapman, etc.) on first launch.

**Note on deployment:** This is a PHP application requiring PHP 8.1+ with the PDO SQLite extension. Deploy to Vercel (via the included vercel.json and vercel-php), Render, a VPS, or any compatible PHP host. GitHub Pages serves only static files and cannot run this PHP backend. On Vercel the SQLite file lives in `/tmp` (ephemeral); for production consider an external database.

---

## 🧪 Running Tests

MenuCraft includes a pure PHP test suite covering price calculation rules, plate validation, and order visibility security:

```bash
php tests/run.php
```

All tests run without requiring any third-party test dependencies.

---

## 📁 Project Structure

```
├── assets/
│   ├── css/
│   │   └── app.css             # Theme variables & custom UI styles
│   └── js/
│       ├── app.js              # Theme switcher, toasts, plate & stock AJAX
│       └── qrcode.min.js       # Standalone client QR generator
├── includes/
│   ├── auth.php                # Authentication & staff claim logic
│   ├── db.php                  # PDO SQLite connection & seeder
│   ├── footer.php              # Shared HTML footer
│   ├── header.php              # Shared header, navbar & mobile bottom bar
│   ├── helpers.php             # Cart, ticket session, currency formatters
│   ├── kitchen_nav.php         # Staff navigation subheader
│   ├── order_build.php         # Server-side order verification & visibility
│   └── pricing.php             # Bulk pricing calculation engine
├── iyabisi/
│   └── kitchenlock/
│       └── index.php           # Hidden kitchen door entrance
├── tests/
│   ├── OrderBuildTest.php      # Order validation unit tests
│   ├── PricingTest.php         # Price calculation unit tests
│   └── run.php                 # PHP test runner
├── index.php                   # Guest Landing Page
├── menu.php                    # Live Menu & Filters
├── plate.php                   # Guest Cart / Plate
├── pay.php                     # Table Note & Checkout
├── my-orders.php               # Guest Order Tracking
├── guest-account.php           # Guest Sign-In / Sign-Up
├── dishes.php                  # Staff Dish Manager
├── stock.php                   # Staff Stock Switches
├── pricing.php                 # Staff Quick Pricing
├── orders.php                  # Staff Kitchen Orders Board
├── share.php                   # Staff QR Code & Share
├── account.php                 # Staff Account Settings
├── logout.php                  # Session logout
├── .htaccess                   # Apache URL rewrite configuration
└── README.md
```

---

## 🌐 Deployment

### Apache / XAMPP / WAMP / cPanel
- Copy the project into your web root (e.g., `htdocs/MenuCraft`).
- The provided `.htaccess` file handles URL routing and blocks direct HTTP access to `menu.db`.

### Nginx
Configure fastcgi to point to `index.php` and allow direct script execution.

### Docker / Cloud Hosting
Run any standard PHP 8+ container pointing to the project directory.

---

## Recent Improvements (Nov 2026)

- **UI Polish**: Enhanced dark mode contrast, smoother theme transitions, better mobile bottom-nav spacing and toast positioning.
- **Accessibility**: Improved focus outlines, better sold-out overlay, and consistent empty states.
- **Robustness**: Prevented double-clicks on add-to-plate and stock toggles; stronger image-error fallbacks; cleaner loading states.
- **Code quality**: Cleaner CSS variables for danger colors and sold-out styling.

The codebase was reviewed for logic, CSRF, cart sync, and order flow. No critical backend bugs were found; the above are targeted UX and defensive improvements.

## Recent Improvements (Dec 2026)

- **UI Accessibility & Motion**: Added prefers-reduced-motion support, larger touch targets on mobile (min 44px), improved focus outlines, and print styles.
- **Security**: Added standard security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy) via .htaccess.
- **Robustness**: Client-side rate limiting on rapid add-to-plate clicks to prevent duplicate requests.
- **Dark Mode & Polish**: Enhanced CSS variables and transitions for smoother theme switching; better empty-state and skeleton utilities available.
- **Mobile UX**: Adjusted sticky filter positioning and toast placement to avoid bottom navigation overlap.

The application continues to enforce CSRF protection, server-side price calculation, and role-based access for kitchen tools.

## Recent Improvements (Dec 2026 - continued)

- **Mobile Navigation**: Changed bottom navigation from sticky to fixed positioning with safe-area inset support for better reliability across devices (iPhone notch, etc.).
- **Favicon & Theme**: Added lightweight SVG favicon and dual theme-color meta tags for better browser UI and PWA feel.
- **Toast & Spacing**: Adjusted toast and main content bottom padding to prevent overlap with the fixed bottom nav.
- **JS Robustness**: Strengthened add-to-plate guard against early returns leaving the lock set.
- **Stock Switch Fix**: Corrected AJAX stock-toggle visual state so the track, dot, and label stay in sync after updates (previously the off-state color drifted).
- **PWA Manifest**: Added a simple web app manifest for better “Add to Home Screen” support on mobile.
- **General Polish**: Continued focus on mobile UX, accessibility, and defensive coding.

No critical backend or logic bugs were identified in the current review; the focus remains on UX robustness, accessibility, and defensive coding.

## Recent Improvements (Dec 2026 - UX & AJAX)

- **Smoother Plate Management**: Quantity increase/decrease and remove actions on the plate now use AJAX (with graceful fallback) so the page no longer fully reloads on every tap. Toast feedback is shown immediately.
- **Better Mobile Consistency**: Refined data attributes and summary updates for portions and totals.
- **General Polish**: Continued defensive coding, accessibility, and reduction of unnecessary page reloads while preserving all existing CSRF, server-side pricing, and role checks.

No critical backend or order-flow bugs were present. These changes improve perceived performance and mobile kitchen/guest UX.

## Latest Polish (Dec 17 2026)

- **Mobile Safe Areas**: Strengthened bottom navigation and toast positioning with `env(safe-area-inset-bottom)` so the UI respects device notches, home indicators, and dynamic islands on iOS/Android.
- **Continued Robustness**: Confirmed CSRF, server-side pricing, cart sync, and rate limiting remain solid across guest and kitchen flows.

## Autonomous Improvements (Dec 22 2026)

- **Smoother Plate Interactions**: Quantity and remove actions now update the plate badge and summary totals immediately via AJAX before a short soft reload, improving perceived performance on mobile.
- **Stronger Error Recovery**: Button states are reliably restored if network or server errors occur during plate updates.
- **Accessibility & Polish**: Enhanced focus styles on dish cards, refined mobile floating checkout positioning with safe-area support, and smoother active states on quantity buttons.
- **Defensive Coding**: Continued protection against double submissions and consistent CSRF + server-side price validation.

The core order flow, kitchen tools, and security model remain unchanged and solid. These changes focus on UX responsiveness and robustness.

## Autonomous Improvements (Dec 26 2026)

- **CSS Completeness**: Restored and completed the custom stylesheet (previously truncated). Added polished bottom-navigation touch targets, stock-switch transitions, print styles, and stronger reduced-motion handling.
- **Mobile UX**: Improved bottom nav active/press states and ensured safe-area padding is applied consistently.
- **General Robustness**: Confirmed CSRF, server-side pricing, cart sync, rate limiting, and order visibility remain solid. No critical backend or logic bugs identified.
- **Polish**: Continued focus on accessibility (focus outlines, reduced motion) and defensive client-side behavior.

The core guest ordering flow, kitchen tools, and security model are unchanged and reliable.

## Autonomous Improvements (Dec 27 2026)

- **UI Polish**: Added dish card hover lift and shadow transitions, improved empty-state styling, and a lightweight skeleton loading utility for future use.
- **Accessibility & Motion**: Maintained reduced-motion support while adding smooth but optional transitions for interactive elements.
- **General Robustness**: Confirmed CSRF tokens, server-side price calculation, cart synchronization, rate limiting, and order visibility checks remain solid. No critical backend or logic bugs identified.
- **Defensive Coding**: Continued focus on image error fallbacks, button state recovery, and safe-area handling for mobile devices.

The core guest ordering flow, kitchen management tools, and security model are unchanged and reliable. These changes improve perceived quality and future maintainability.

## Autonomous Improvements (Dec 28 2026)

- **Sold-Out Overlay Polish**: Added dedicated CSS for the sold-out overlay on dish cards (`.sold-out-overlay`) with improved contrast and dark-mode support, so the "Sold Out" badge is clearer and more consistent.
- **Accessibility & Focus**: Strengthened focus-visible styles across interactive elements for better keyboard navigation.
- **General Robustness**: Re-confirmed CSRF protection on all mutating endpoints, server-side price and availability checks, cart synchronization, rate limiting, and order visibility rules. No critical backend, logic, or security issues identified.
- **UI Consistency**: Continued refinement of theme variables, mobile safe areas, and defensive client-side behavior.

The core guest ordering flow, kitchen management tools, and security model remain solid and unchanged. These updates improve visual clarity and accessibility.
