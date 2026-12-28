# DD Accessories — Implementation Roadmap

Phased build order. ✅ = delivered in the current scaffold pass, 🔜 = planned next.

## Phase 0 — Foundation ✅
- Monorepo layout, docs (plan, schema, roadmap).
- Backend: Express app, config, pooled `pg` + Knex, error handling, security middleware.
- DB: Knex migrations for all tables + seed (categories, products, admin user).

## Phase 1 — Auth & users ✅
- Register, login, refresh, logout (JWT access + httpOnly refresh, rotation).
- bcrypt hashing, RBAC middleware (`customer` / `admin`).
- `GET /me`, profile update, address CRUD.

## Phase 2 — Catalog ✅
- Categories CRUD (admin) + public listing/tree.
- Products CRUD (admin) + public list with **search, filters, sort, pagination**.
- Product detail by slug, featured products, product images.

## Phase 3 — Cart & wishlist ✅
- Server-side cart (add/update/remove/clear), line totals, stock checks.
- Wishlist add/remove/list.

## Phase 4 — Checkout, payments & orders ✅ (core) / 🔜 (hardening)
- Create order from cart (transactional stock decrement).
- Razorpay: create provider order, verify signature webhook, mark paid.
- Order listing + detail for customer; status updates for admin.

## Phase 5 — Frontend storefront ✅ (core pages) / 🔜 (polish)
- Layout, header/nav, footer, home with featured products.
- Catalog page with filters/search/sort/pagination, product cards.
- Product detail page (SSR + JSON-LD), add to cart/wishlist.
- Cart page, wishlist page, checkout flow (address + Razorpay).

## Phase 6 — Auth UI + customer dashboard ✅ (core)
- Login/register pages, auth store, protected routes.
- Dashboard: orders list/detail, profile, addresses.

## Phase 7 — Admin panel ✅ (core)
- Admin layout + guard, dashboard metrics.
- Manage products, categories, orders, users.

## Phase 8 — SEO, performance, hardening 🔜
- `sitemap.ts`, `robots.ts`, metadata per page, JSON-LD.
- Image optimization, caching headers, Lighthouse pass.
- Jest/supertest API tests, RTL component tests, CI.
- Rate-limit tuning, audit logging, email notifications.

## Running order for a new environment
1. `backend`: configure `.env` → `npm i` → `npm run migrate` → `npm run seed` → `npm run dev`.
2. `frontend`: configure `.env.local` → `npm i` → `npm run dev`.
