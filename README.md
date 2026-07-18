# ShopHub

**ShopHub** is a full-stack marketplace-style e-commerce application inspired by large multi-vendor storefronts (search, categories, flash deals, ratings, wishlist, cart, and checkout). It is organized as a monorepo with a React client and an Express API backed by PostgreSQL, with optional Stripe PaymentIntents for payments.

---

## Table of contents

1. [Overview](#overview)
2. [Tech stack](#tech-stack)
3. [Repository structure](#repository-structure)
4. [Features](#features)
5. [Architecture](#architecture)
6. [API reference](#api-reference)
7. [Database](#database)
8. [Environment variables](#environment-variables)
9. [Prerequisites](#prerequisites)
10. [Getting started](#getting-started)
11. [Run commands](#run-commands)
12. [Demo walkthrough](#demo-walkthrough)
13. [Payments (Stripe & demo mode)](#payments-stripe--demo-mode)
14. [Scripts reference](#scripts-reference)
15. [Security notes](#security-notes)
16. [Troubleshooting](#troubleshooting)

---

## Overview

| Layer | Responsibility |
|--------|----------------|
| **Client** (`/client`) | Catalog UI, cart sidebar, auth screens, checkout, orders, wishlist. State via Redux Toolkit. |
| **Server** (`/server`) | REST API: JWT auth, products, reviews, wishlist, orders, Stripe/demo checkout. |
| **Database** | PostgreSQL schema for users, categories, products, reviews, wishlists, orders, order items. |

Default local URLs:

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| Health check | http://localhost:5000/api/health |
| PostgreSQL (Docker) | `localhost:5433` |

> **Note:** The project uses Docker Postgres on port **5433** so it does not conflict with a system Postgres already bound to `5432`.

---

## Tech stack

### Frontend

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Redux Toolkit** + **React Redux** (products, cart, auth, wishlist, orders)
- **React Router** for pages
- **Axios** API client with JWT interceptor
- **Stripe.js** packages ready for Payment Element integration when keys are configured

### Backend

- **Node.js** (≥ 20) + **Express 5** + **TypeScript** (`tsx` for development)
- **PostgreSQL** via `pg` connection pool
- **JWT** (`jsonwebtoken`) + **bcryptjs** for auth
- **Helmet**, **CORS**, **Morgan**, **express-validator**
- **Stripe** SDK for PaymentIntents (optional; demo checkout works without keys)

---

## Repository structure

```
pos_javascript/
├── README.md                 # This file
├── package.json              # Root convenience scripts
├── .gitignore
│
├── client/                   # React SPA
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.ts
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── app/              # Redux store
│       ├── features/         # RTK slices (products, cart, userAuth, wishlist, orders)
│       ├── components/       # Header, ProductCard, CartSidebar
│       ├── pages/            # Route screens
│       ├── services/         # Axios instance
│       ├── hooks/            # Typed Redux hooks
│       ├── types/            # Shared TS interfaces
│       └── utils/            # Money / rating formatters
│
└── server/                   # Express API
    ├── .env.example
    ├── db/
    │   └── schema.sql        # Tables, indexes, triggers, seed data
    └── src/
        ├── index.ts          # App entry + middleware + route mounts
        ├── config/           # Env + DB pool
        ├── controllers/      # Auth, products, wishlist, orders
        ├── middleware/       # JWT auth, validation
        ├── routes/           # REST routers
        ├── services/         # Stripe / demo PaymentIntent helper
        └── utils/            # JWT, password hashing, row mappers
```

---

## Features

### Storefront

- Hero banner and **flash deal** highlighting
- **Category grid** (8 seeded categories)
- Product grid with **discount badges**, free-shipping tags, sold counts, star ratings
- **Search** (full-text + name match)
- Filters: category, price range, free shipping, flash deals, minimum rating
- Sort: best selling, rating, newest, price ascending/descending
- Pagination

### Product detail

- Image gallery
- Seller name, stock, pricing vs compare-at price
- Add to cart (quantity) and wishlist
- Customer **reviews** (create/update one review per user per product)

### Cart & checkout

- Persistent cart (localStorage) and slide-over **cart sidebar**
- Checkout with shipping address
- Automatic shipping (free if all lines free-ship or subtotal ≥ $50) and estimated tax (8%)
- Stock reservation during checkout transaction
- Order confirmation and **order history** with status badges

### Account

- Register / login with JWT
- Wishlist sync for authenticated users
- Protected routes: checkout, orders, wishlist mutations

---

## Architecture

```
┌─────────────┐     JWT + JSON      ┌─────────────┐      SQL       ┌────────────┐
│  React SPA  │ ◄─────────────────► │  Express    │ ◄────────────► │ PostgreSQL │
│  Redux RTK  │     /api/*          │  REST API   │                │            │
└─────────────┘                     └──────┬──────┘                └────────────┘
                                           │
                                           │ PaymentIntent (optional)
                                           ▼
                                      ┌─────────┐
                                      │ Stripe  │
                                      └─────────┘
```

**State management (client):**

| Slice | Role |
|-------|------|
| `products` | Catalog, filters, PDP, reviews (`createAsyncThunk`) |
| `cart` | Line items, sidebar open state, localStorage persist |
| `userAuth` | Register/login/me, token in localStorage |
| `wishlist` | Saved product IDs and list |
| `orders` | Checkout session + order history |

**Server layering:** routes → controllers → DB/`stripeService` → PostgreSQL.

---

## API reference

Base URL: `http://localhost:5000/api`  
Auth header: `Authorization: Bearer <token>`

### Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | No | Liveness + whether Stripe secret is configured |

### Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | No | Create account (`email`, `password`, `firstName`, `lastName`) |
| `POST` | `/auth/login` | No | Login → `{ user, token }` |
| `GET` | `/auth/me` | Yes | Current user |

### Products

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/products` | No | List/filter/sort/paginate |
| `GET` | `/products/categories` | No | Category list |
| `GET` | `/products/:slug` | No | Product by slug |
| `GET` | `/products/:slug/reviews` | No | Reviews |
| `POST` | `/products/:slug/reviews` | Yes | Create/update review |

**Query params for `GET /products`:**  
`page`, `limit`, `category`, `search`, `sort` (`popular` \| `rating` \| `newest` \| `price_asc` \| `price_desc`), `minPrice`, `maxPrice`, `freeShipping`, `flashDeal`, `minRating`

### Wishlist

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/wishlist` | Yes | Full saved products |
| `GET` | `/wishlist/ids` | Yes | Product ID list |
| `POST` | `/wishlist` | Yes | Body: `{ productId }` |
| `DELETE` | `/wishlist/:productId` | Yes | Remove |

### Orders

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/orders/checkout` | Yes | Create order + PaymentIntent (or demo intent) |
| `POST` | `/orders/confirm-demo` | Yes | Confirm demo payment (`{ orderId }`) |
| `GET` | `/orders` | Yes | Current user’s orders |
| `GET` | `/orders/:id` | Yes | Single order |

---

## Database

Schema file: [`server/db/schema.sql`](server/db/schema.sql)

### Tables

| Table | Purpose |
|-------|---------|
| `users` | Accounts, bcrypt password hash, role (`customer` \| `admin`) |
| `categories` | Browse categories |
| `products` | Catalog (cents pricing, flash deals, ratings, seller, stock) |
| `product_reviews` | 1–5 star reviews (unique per user/product); rating aggregates refresh via trigger |
| `wishlists` | User ↔ product favorites |
| `orders` | Checkout header, Stripe IDs, amounts, shipping JSON |
| `order_items` | Line snapshots at purchase time |

Money is stored as **integer cents** to avoid floating-point errors and to match Stripe’s amount unit.

### Seed data

- 8 categories  
- 12 sample products (electronics, fashion, home, beauty, sports, toys, automotive, phones)  
- Optional admin row (prefer registering a fresh user for demos)

Apply schema:

```bash
PGPASSWORD=postgres psql -h localhost -p 5433 -U postgres -d ecommerce -f server/db/schema.sql
```

---

## Environment variables

### Server — `server/.env`

Copy from `server/.env.example`:

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | API port (default `5000`) |
| `NODE_ENV` | No | `development` \| `production` |
| `DATABASE_URL` | Yes | e.g. `postgresql://postgres:postgres@localhost:5433/ecommerce` |
| `JWT_SECRET` | Yes | Long random string for signing tokens |
| `JWT_EXPIRES_IN` | No | Default `7d` |
| `BCRYPT_SALT_ROUNDS` | No | Default `12` |
| `CLIENT_URL` | Yes | CORS origin, e.g. `http://localhost:5173` |
| `STRIPE_SECRET_KEY` | No | `sk_test_...` — omit for demo checkout |
| `STRIPE_WEBHOOK_SECRET` | No | For future webhook verification |

### Client — `client/.env`

Copy from `client/.env.example`:

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | Yes | e.g. `http://localhost:5000/api` |
| `VITE_STRIPE_PUBLISHABLE_KEY` | No | `pk_test_...` when using live Stripe Elements |

Never commit real `.env` files; they are gitignored.

---

## Prerequisites

- **Node.js** 20+
- **npm** 10+
- **Docker** (recommended for Postgres) **or** a local PostgreSQL 14+ instance
- **psql** client (to apply `schema.sql`)

---

## Getting started

### 1. Start PostgreSQL (Docker)

```bash
docker start ecommerce-pg 2>/dev/null || docker run -d --name ecommerce-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ecommerce \
  -p 5433:5432 \
  postgres:16-alpine
```

Wait until ready:

```bash
docker exec ecommerce-pg pg_isready -U postgres
```

### 2. Apply schema

```bash
cd /path/to/pos_javascript
PGPASSWORD=postgres psql -h localhost -p 5433 -U postgres -d ecommerce -f server/db/schema.sql
```

### 3. Configure environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` and set a strong `JWT_SECRET`. Confirm `DATABASE_URL` uses port **5433**.

### 4. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 5. Run the apps

Use **two terminals** (see [Run commands](#run-commands)).

---

## Run commands

Run backend and frontend **separately** in different terminals.

### Backend

```bash
cd server
npm run dev
```

- Process: `tsx watch src/index.ts`
- URL: **http://localhost:5000**

### Frontend

```bash
cd client
npm run dev
```

- Process: Vite
- URL: **http://localhost:5173** (Vite may pick the next free port if 5173 is busy)

### Optional: from repo root

```bash
npm run dev:server   # backend only
npm run dev:client   # frontend only
```

### Production build

```bash
cd client && npm run build && npm run preview
cd server && npm run build && npm start
```

---

## Demo walkthrough

1. Open the frontend URL.
2. **Register** a new account (password ≥ 8 characters).
3. Browse categories, apply filters, open a product.
4. **Add to cart** / save to **wishlist**.
5. Open the cart sidebar → **Proceed to Checkout**.
6. Enter a shipping address → pay (demo mode confirms immediately).
7. Open **Orders** to see the paid order and line items.
8. On a product page, submit a **review** while logged in.

---

## Payments (Stripe & demo mode)

| Mode | When | Behavior |
|------|------|----------|
| **Demo** | `STRIPE_SECRET_KEY` empty or not starting with `sk_` | API returns a fake `clientSecret`; client calls `/orders/confirm-demo` and marks the order paid. |
| **Stripe** | Valid `sk_test_...` / `sk_live_...` | Real PaymentIntent created. Wire `@stripe/react-stripe-js` Payment Element to `clientSecret` on the checkout page for card capture. |

Health endpoint reports `stripeConfigured: true|false`.

---

## Scripts reference

### Root `package.json`

| Script | Description |
|--------|-------------|
| `npm run dev:client` | Start Vite client |
| `npm run dev:server` | Start Express API |
| `npm run build` | Build client + server |
| `npm run db:schema` | Apply schema using `$DATABASE_URL` |

### Server `package.json`

| Script | Description |
|--------|-------------|
| `npm run dev` | Dev server with reload |
| `npm run build` | Compile TypeScript → `dist/` |
| `npm start` | Run compiled `dist/index.js` |
| `npm run db:schema` | Apply `db/schema.sql` |

### Client `package.json`

| Script | Description |
|--------|-------------|
| `npm run dev` | Vite development server |
| `npm run build` | Typecheck + production bundle |
| `npm run preview` | Preview production build |
| `npm run lint` | Oxlint |

---

## Security notes

- Passwords are hashed with **bcrypt** (configurable salt rounds).
- API uses **JWT** Bearer tokens; do not store secrets in the client beyond the token.
- **Helmet** and CORS (locked to `CLIENT_URL`) are enabled on the API.
- Input validation on auth routes via **express-validator**.
- Checkout uses a **DB transaction** with row locks to reduce overselling.
- Rotate `JWT_SECRET` and Stripe keys for any deployed environment.
- Keep `.env` out of version control.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|----------------|-----|
| `password authentication failed` on port 5432 | Local Postgres credentials differ | Use Docker on **5433** and the `DATABASE_URL` in `.env.example` |
| API starts but products empty / 500s | Schema not applied or wrong DB | Re-run `schema.sql` against the DB in `DATABASE_URL` |
| CORS errors in browser | `CLIENT_URL` ≠ actual Vite origin | Match `CLIENT_URL` to the URL Vite prints (including port) |
| Frontend cannot reach API | Wrong `VITE_API_URL` or API down | Confirm `curl http://localhost:5000/api/health` |
| Port 5173 in use | Another Vite/process running | Use the alternate port Vite suggests, or stop the old process |
| Checkout fails “Insufficient stock” | Stock depleted in DB | Re-seed or update `products.stock_quantity` |
| Wishlist / orders redirect to login | No token or expired JWT | Register/login again |

---

## License

Private project — all rights reserved unless otherwise stated by the repository owner.
