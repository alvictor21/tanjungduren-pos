# Tanjung Duren POS API

Laravel 12 REST API for the POS frontend. Authentication uses Laravel Sanctum stateful SPA sessions with HttpOnly cookies (no token is exposed to JavaScript). PostgreSQL is the target database.

## Setup

1. Install PHP 8.2+, Composer, PostgreSQL 14+ and enable `pdo_pgsql`.
2. Create a PostgreSQL database named `tanjung_duren_pos` (or update environment values).
3. Copy `.env.example` to `.env`, set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, and set a production-safe `APP_KEY` with `php artisan key:generate`.
4. Run `php artisan migrate` if needed, then `php artisan db:seed` to create a local admin and starter catalog. Default local credentials are `admin@tanjungduren.local` / `ChangeMe123!`; set `POS_ADMIN_EMAIL` and `POS_ADMIN_PASSWORD` in `.env` before seeding outside local development.
5. Run `php artisan storage:link` for uploaded product images.
6. Start locally with `php artisan serve`.

The `.env` file is intentionally not tracked. `database/schema/pgsql.sql` is a reference schema; Laravel migrations are the source of truth.

## API

All endpoints are prefixed with `/api/v1`. Login establishes a server-side session; subsequent requests send the HttpOnly session and XSRF cookies automatically. No auth token is persisted in localStorage or sessionStorage. Set the frontend origin in `FRONTEND_URL` and its host in `SANCTUM_STATEFUL_DOMAINS`.

- `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- `GET|POST|GET{id}|PUT|PATCH|DELETE /categories`
- `GET|POST|GET{id}|PUT|PATCH|DELETE /products`
- `GET|POST|GET{id}|PUT|PATCH|DELETE /orders`
- `POST /orders/{order}/pay`, `GET /transactions`, `GET /transactions/{transaction}`
- `GET|POST|GET{id} /inventory-movements` (mutations are append-only)
- `GET /reports`, `GET /reports/{report}`
- `GET /work-sessions`, `POST /work-sessions/start`, `POST /work-sessions/{workSession}/stop`

Products and categories use numeric primary keys for all foreign keys and human-readable generated codes for display. Order item price/category/cost snapshots preserve history. Stopping a work session writes a daily report and category summaries in one DB transaction. Profit uses paid transaction totals less snapshotted COGS.

## Main tables

`users`, `categories`, `products`, `orders`, `order_items`, `payments`, `stock_movements`, `work_sessions`, `daily_reports`, `report_category_summaries`, and Sanctum `personal_access_tokens`. Laravel also creates cache, queue, password reset, and session tables.
