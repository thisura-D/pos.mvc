# POS Web

A web-based point of sale system, rebuilt from the original Swing `pos.mvc` app.
Runs in any browser, stores everything in MySQL or PostgreSQL (e.g. Supabase).

**Stack:** Java 21 · Spring Boot 4 · Spring MVC + Thymeleaf · Spring Data JPA · Flyway · MySQL 8 or PostgreSQL · Bootstrap 5

## Features

| Area | What it does |
|---|---|
| Dashboard | Today's sales and order count, this month's sales, low-stock list, recent orders |
| Customers | Add, edit, delete, search (name, city, phone), paging, profile page with order history |
| Items | Add, edit, delete, search (code, description), paging, reorder level with low-stock badges |
| New sale | Find items by code or name, live cart and totals, per-line discount %, walk-in or named customer |
| Orders | Order history with search (order number or customer), printable receipt showing who served |
| Logins | Manager and Cashier roles, user management page, hashed passwords |

Rules the app enforces:

- An order and its stock deductions are saved in one transaction: all or nothing.
- Stock is checked and row-locked when an order is placed, so two tills can't sell the same last unit.
- Prices come from the database, never from the browser. Each order line keeps the price at the time of sale, so old receipts don't change when prices do.
- Customers with orders and items that appear on orders can't be deleted.
- Item codes are unique. Every form is validated, with errors shown next to the field.
- Money is `BigDecimal` and `DECIMAL` in MySQL. No floating-point rounding errors.

## Logins and roles

| | Cashier | Manager |
|---|---|---|
| Sales, orders, dashboard | ✓ | ✓ |
| Add / edit customers | ✓ | ✓ |
| View items | ✓ | ✓ |
| Add / edit items and prices | | ✓ |
| Delete customers and items | | ✓ |
| Manage users and passwords | | ✓ |

On first start, when there are no users yet, the app creates a `manager` and a `cashier` login.
The passwords come from `MANAGER_PASSWORD` and `CASHIER_PASSWORD`. If those aren't set, random passwords are generated and printed **once** in the startup log, so look for the box of `=====` lines.
After that, change passwords and add people on the **Users** page. The environment variables are only read when the user table is empty.

Passwords are stored as BCrypt hashes, never as plain text.

## Run it

### 1. MySQL

Create a database and a user. Don't use `root` for apps.

```sql
CREATE DATABASE pos_web;
CREATE USER 'pos'@'localhost' IDENTIFIED BY 'pos';
GRANT ALL ON pos_web.* TO 'pos'@'localhost';
```

The tables and sample data are created automatically on first start (see `src/main/resources/db/migration`).

### 2. Start the app

Needs Java 21+. Maven comes with the project (`mvnw`).

```bash
./mvnw spring-boot:run
```

On Windows, use `mvnw.cmd spring-boot:run`. Then open <http://localhost:8080>.

### Configuration

Defaults are in `src/main/resources/application.properties`. Override them with environment variables instead of editing the file:

| Variable | Default |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/pos_web` |
| `DB_USER` | `pos` |
| `DB_PASSWORD` | `pos` |
| `PORT` | `8080` |
| `SHOP_NAME` | `SuperMart POS` |
| `CURRENCY` | `Rs.` |
| `MANAGER_USERNAME` / `MANAGER_PASSWORD` | `manager` / random, printed in the log |
| `CASHIER_USERNAME` / `CASHIER_PASSWORD` | `cashier` / random, printed in the log |

### Build a jar

```bash
./mvnw package
java -jar target/pos-web-1.0.0.jar
```

### Tests

```bash
./mvnw test
```

The tests run against an in-memory H2 database, so they don't need MySQL.

## Deploy (Render + a hosted database)

The app runs on [Render](https://render.com) from the `Dockerfile`. The database can be MySQL or PostgreSQL. The driver is picked from `DB_URL`, and Flyway runs the matching scripts in `db/migration/mysql` or `db/migration/postgresql`.

### Option A: Supabase (PostgreSQL)

1. **Supabase:** create a project, ideally in the same region as your Render service. Write down the database password you set.
2. Click **Connect** at the top of the dashboard and choose **Session pooler**. Don't use the "Direct connection": it's IPv6-only and Render can't reach it.
   It shows something like `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-REGION.pooler.supabase.com:5432/postgres`.
3. **Render** environment variables:
   - `DB_URL` = `jdbc:postgresql://aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require` (your host)
   - `DB_USER` = `postgres.abcdefgh` (the part before the `:`, including the dot)
   - `DB_PASSWORD` = your Supabase database password

Every table has Row Level Security switched on with no policies. Supabase's public REST API therefore can't read them, while the app, as the table owner, isn't affected.

Free Supabase projects pause after a week with no activity. Restore it from the dashboard.

### Option B: Aiven (MySQL)

1. **Aiven:** create a free MySQL service. From its Overview page, note the host, port, user (`avnadmin`), password and database (`defaultdb`).
2. **Render** environment variables:
   - `DB_URL` = `jdbc:mysql://HOST:PORT/defaultdb?sslMode=REQUIRED`
   - `DB_USER` = `avnadmin`
   - `DB_PASSWORD` = the Aiven password

### Render service

New → Web Service → connect this GitHub repo and branch. Root directory `NEWmvc`, runtime Docker, instance type Free, health check path `/`, plus the variables above. Flyway creates the tables on the first start. Every push to the branch redeploys automatically.

Alternatively, `render.yaml` at the repo root sets this up as a Render Blueprint.

The free Render plan sleeps after 15 minutes without traffic, so the first request after that takes about a minute.

## Project layout

```
src/main/java/pos
├── domain/       JPA entities: Customer, Item, CustomerOrder, OrderLine
├── repository/   Spring Data repositories (all SQL lives here)
├── service/      Business rules: stock checks, totals, transactions, delete rules
└── web/          Controllers and form objects. No business logic.
src/main/resources
├── db/migration/ Flyway scripts, one folder per database (mysql/, postgresql/): schema, sample data, users
├── templates/    Thymeleaf pages
└── static/       CSS and the New Sale page script
```

Request flow: **browser → controller (web) → service → repository → database**, and back through a Thymeleaf view.

## Not included yet

- Locking an account after many wrong passwords.
- Refunds or voiding orders.
- Barcode scanner support beyond typing the item code. Most USB scanners type the code and press Enter, which already works on the New Sale page.
