# DD Accessories - Development Plan & Architecture

## 1. Goals

Build a scalable, maintainable, production-ready e-commerce platform for an accessories
store with a modern UI/UX, secure auth, full catalog + cart + checkout + order management,
a customer dashboard, and an admin panel.

### Non-functional requirements
- **Responsive & mobile-first** (Tailwind, fluid layouts).
- **SEO-friendly** (Next.js App Router metadata API, SSR/SSG for catalog pages, sitemap, JSON-LD).
- **Secure** (JWT access/refresh, bcrypt, Helmet, rate limiting, input validation, parameterized SQL).
- **Scalable architecture** (feature-modular backend, stateless API, connection-pooled DB).
- **Clean, reusable code** (service/controller separation, shared UI components, typed API client).

## 2. Architecture overview

```
┌──────────────┐        REST / JSON        ┌──────────────────┐        SQL        ┌────────────┐
│  Next.js app │  ───────────────────────► │  Express REST API │ ───────────────► │ PostgreSQL │
│ (App Router) │  ◄─────────────────────── │  (Node.js)        │ ◄─────────────── │            │
└──────────────┘      JWT (httpOnly +      └──────────────────┘   pg pool + knex  └────────────┘
                       bearer) auth
         │
         └── Zustand stores (cart, wishlist, auth), SWR/fetch data layer
```

- **Separation of concerns:** Next.js is purely the presentation layer + BFF-light fetching.
  All business rules, pricing, stock, and payment logic live in the Express API.
- **Stateless API:** JWT-based; horizontally scalable behind a load balancer.
- **DB access:** single pooled `pg` connection via Knex; all queries parameterized.

## 3. Backend design (feature-modular)

Each feature is a self-contained module with routes → controller → service → DB:

```
backend/src/modules/<feature>/
  <feature>.routes.js        # Express router, maps HTTP → controller
  <feature>.controller.js    # req/res handling, calls service, formats response
  <feature>.service.js       # business logic + DB queries (knex)
  <feature>.validation.js    # Joi schemas for request validation
```

Modules: `auth`, `users`, `categories`, `products`, `cart`, `wishlist`, `orders`,
`payments`, `addresses`, `reviews`, `admin`.

Cross-cutting (`src/middleware`): `authenticate`, `authorize(role)`, `validate(schema)`,
`errorHandler`, `notFound`, `rateLimiter`.

## 4. Frontend design

- **App Router** with route groups:
  - `(storefront)` - home, catalog, product, cart, wishlist, checkout.
  - `(auth)` - login, register, forgot password.
  - `(dashboard)` - customer account: orders, profile, addresses.
  - `admin` - protected admin panel: dashboard, products, categories, orders, users.
- **State:** Zustand for client cart/wishlist/auth; server components + fetch for catalog SEO.
- **Styling:** Tailwind CSS + a small design-system of reusable components.
- **Data layer:** typed `apiClient` wrapper around `fetch` with auth + error normalization.

## 5. Security

- Passwords hashed with bcrypt (cost 12).
- JWT access token (short-lived) + refresh token (httpOnly cookie, rotation).
- RBAC: `customer` / `admin` roles enforced by `authorize` middleware.
- Helmet, CORS allowlist, `express-rate-limit`, Joi validation on every mutating route.
- All SQL parameterized through Knex (no string concatenation).
- Secrets via environment variables only; `.env` git-ignored.

## 6. SEO

- Per-page `generateMetadata` (title, description, OpenGraph).
- Product pages: JSON-LD `Product` structured data.
- `sitemap.ts` + `robots.ts`.
- Semantic HTML, image `alt`, fast LCP via `next/image`.

## 7. Testing & quality (roadmap)

- Backend: Jest + supertest for API integration tests.
- Frontend: component tests with React Testing Library.
- ESLint + Prettier across both apps.

See `ROADMAP.md` for the phased build order and `SCHEMA.md` for the data model.
