# VibePass Backend API

**Developer:** Pasindu Gimhana (ICT24845)  
**Technology Stack:** Node.js, Express.js (ES Modules), Supabase (PostgreSQL + Auth), Zod Validation, Helmet, CORS, Express-Rate-Limit.

---

## 1. Quick Start

### Prerequisites
* Node.js v18+ or v20+
* npm v9+

### Setup & Run
```bash
# 1. Navigate to the server folder
cd server

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and supply your Supabase project URL and keys

# 4. Run automated tests
npm test

# 5. Start development server (with nodemon auto-reload)
npm run dev

# 6. Start production server
npm start
```

---

## 2. Environment Variables (`.env`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Local server port | `5000` |
| `NODE_ENV` | Environment mode | `development` / `production` |
| `CLIENT_ORIGIN` | Allowed Frontend CORS Origin | `http://localhost:5173` |
| `SUPABASE_URL` | Supabase Project URL | `https://your-project.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Public / Anon API key | `eyJhbGci...` |
| `SUPABASE_SECRET_KEY` | Server-only Service Role key | `eyJhbGci...` |

---

## 3. Implemented API Endpoints

### Public Endpoints
* `GET /api/health` — Server health check
* `GET /api/events` — List of published events with categories & ticket tiers
* `GET /api/events/:id` — Details of a single published event

### Authentication & Profile
* `GET /api/me` — Current authenticated user profile

### Promo Codes (Attendee)
* `POST /api/promos/validate` — Authoritative server discount & total calculation
* `GET /api/promos/my-status` — Summary of attendee promo eligibility (WELCOME20 / WEEKEND10)

### Orders & Booking (Attendee)
* `POST /api/orders` — Atomic ticket stock decrement & pending order creation
* `GET /api/orders/my` — Caller's order history
* `GET /api/orders/:id` — Specific order status (strictly caller-owned or admin)

### Demo Payments & Tickets (Owner / Admin)
* `POST /api/payments/verify` — Idempotent demo payment verification & unique ticket issuance
* `GET /api/tickets/my` — Attendee's issued tickets list
* `POST /api/tickets/check-in` — Ticket verification & check-in (Admin / Organizer)

---

## 4. Testing
Run the automated test suite covering all milestones:
```bash
npm test
```
