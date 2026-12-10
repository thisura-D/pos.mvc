# POS Web (Next.js)

The same point-of-sale app as [`../NEWmvc`](../NEWmvc), rebuilt in TypeScript so it can run on **Vercel**.
It uses **the same Supabase database** as the Java app, so both apps share data and logins:
an order placed in one shows up in the other, and the `manager` / `cashier` passwords work in both.

**Stack:** Next.js 16 (App Router, server components, server actions) · React 19 · TypeScript · postgres.js · Bootstrap 5 · Vitest

## How it maps to the Java app

| Java (`NEWmvc`) | Next.js (`NEWnext`) |
|---|---|
| Thymeleaf templates | React pages in `src/app` |
| Controllers | Server actions (`actions.ts` next to each page) |
| Services + repositories | `src/lib/services/*.ts`: plain SQL |
| Bean Validation | Zod schemas in `src/lib/validation.ts` |
| Spring Security | Signed session cookie (`src/lib/session.ts`) + `requireUser` / `requireManager` |
| BigDecimal | Whole cents in BigInt (`src/lib/money.ts`) |
| Flyway | **Not here.** The Java app owns the tables. This app only reads and writes rows. |

## Rules both apps share

- Cashier: sales, orders, add/edit customers, view items. Manager: also edit items and prices, delete, and manage users.
- Prices come from the database at checkout, never from the browser.
- Stock is locked (`SELECT … FOR UPDATE`) while an order is saved, so two tills can't sell the same last units.
- Passwords are bcrypt hashes in Spring's `{bcrypt}` format. Each app accepts the other's.
- Every page and every server action checks the login itself. `src/proxy.ts` is only a first gate.

## Deploy on Vercel

1. **Supabase → Connect → Direct → Method: "Transaction pooler"** (port **6543**). Vercel starts many
   short-lived functions; the transaction pooler is built for that. (Render's Java app keeps using the Session pooler.)
2. **vercel.com** → sign in with GitHub → **Add New → Project** → import this repo.
3. **Root Directory:** `NEWnext`. Framework: Next.js (detected). Set the production branch to the one you use.
4. **Environment variables:**

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | `postgresql://postgres.PROJECTREF:PASSWORD@aws-1-REGION.pooler.supabase.com:6543/postgres?sslmode=require` |
   | `SESSION_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
   | `SHOP_NAME` | optional, default `SuperMart POS` |
   | `APP_TIMEZONE` | optional, default `UTC` (same as the Java app on Render) |

5. **Settings → Functions → Function Region:** pick the region nearest your Supabase project (e.g. Singapore, `sin1`).
6. Deploy. Every push to the branch redeploys.

The tables must already exist: the Java app creates them on its first start. Vercel's free Hobby plan is for non-commercial use.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in DATABASE_URL and SESSION_SECRET
npm run dev                  # http://localhost:3000
```

## Tests

```bash
npm test
```

They need a local PostgreSQL. The test database (default `postgresql://pos:pos@localhost:5432/pos_next_test`,
override with `TEST_DATABASE_URL`) is wiped and rebuilt from `../NEWmvc/src/main/resources/db/migration/postgresql`
on every run, so the tests always use the real production schema. It refuses to wipe anything that isn't local and named `*test*`.

## Layout

```
src/app/login            Sign-in page and the login/logout actions
src/app/(app)            Every signed-in page: dashboard, customers, items, orders, users
src/components           Sidebar, flash messages, tables, form helpers
src/lib/services         All SQL: one file per area, same rules as the Java services
src/lib                  Database, sessions, passwords, money, formatting, validation
src/proxy.ts             Redirects visitors without a login cookie to /login
test/                    Vitest: money maths, validation, orders, stock locking, users, Java password compatibility
```
