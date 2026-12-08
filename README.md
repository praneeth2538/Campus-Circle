# Campus Circle

Independent group food-ordering prototype for a campus pilot. Demonstration mode only: no real Swiggy integration, delivery, payment, or official restaurant partnership.

## Run locally

### 1. Backend
```powershell
cd d:\swiggy\backend
npm install
npx prisma generate
npx prisma db push
npm run dev
```
API and Socket.IO: `http://localhost:4000`

### 2. Frontend
```powershell
cd d:\swiggy\frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | student@campuscircle.demo | student123 |
| Restaurant | restaurant@campuscircle.demo | restaurant123 |
| Admin | admin@campuscircle.demo | admin123 |

Development credentials are intentionally demo-only. Do not use them in production.

## Judge workflow

1. Open `/auth` and log in as the student.
2. Create a circle or use room code `NXT240`.
3. Open `/cart/NXT240`, add a menu item, and change its quantity.
4. Choose a payment split and run simulated checkout.
5. Open `/orders` for tracking.
6. Log in with the restaurant account and process incoming orders.
7. Log in with the admin account to view demo analytics and the business case.

## Architecture

- React 19, TypeScript, Vite, React Router, Recharts, Lucide
- Express, Socket.IO, Zod, JWT, bcrypt
- Prisma SQLite for local demonstration; provider can be changed to PostgreSQL in production
- Browser and server share room/cart/order state through REST and Socket.IO

## Environment

Backend `.env`:

```text
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET="change-this-in-production"
DEMO_MODE=true
```

## Data and research rules

Restaurant, user, order, and analytics records are clearly seeded demonstrations. The research module contains no real survey findings and explicitly separates assumptions from collected evidence. Real CSV survey imports should replace demo records before research conclusions are used.

## Major limitations

- Payments and delivery are simulated.
- No real Swiggy API or delivery partner is connected.
- SQLite is the local database; production deployment should use PostgreSQL with migration review.
- Demo account provisioning is development-only.
