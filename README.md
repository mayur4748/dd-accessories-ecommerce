# DD Accessories — E-commerce Platform

A modern, full-stack, production-ready e-commerce platform.

- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS + Zustand
- **Backend:** Node.js + Express.js (REST API)
- **Database:** PostgreSQL (accessed via `pg` + Knex query builder & migrations)
- **Auth:** JWT (access + refresh), bcrypt password hashing, role-based access control
- **Payments:** Razorpay
- **Media:** Local/disk uploads (pluggable to S3/Cloudinary)

## Monorepo layout

```
Website_DD_Accessories/
├── backend/      # Express REST API, Knex migrations/seeds, business logic
├── frontend/     # Next.js App Router storefront + customer dashboard + admin panel
├── docs/         # Architecture plan, DB schema, implementation roadmap
└── README.md
```

## Quick start

### 1. Database
Create a PostgreSQL database:
```sql
CREATE DATABASE dd_accessories;
```

### 2. Backend
```bash
cd backend
cp .env.example .env        # fill in DB + JWT + Razorpay secrets
npm install
npm run migrate             # create tables
npm run seed                # load categories + sample products + admin user
npm run dev                 # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

Default seeded admin: `admin@ddaccessories.com` / `Admin@12345`

See [`docs/PLAN.md`](docs/PLAN.md), [`docs/SCHEMA.md`](docs/SCHEMA.md), and [`docs/ROADMAP.md`](docs/ROADMAP.md) for full details.
