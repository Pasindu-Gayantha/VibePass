# VibePass Backend API Specification & Contract

**Author:** Pasindu Gimhana (ICT24845) - Backend Developer  
**Status:** Reviewed, Hardened & Tested (**31 Automated Tests Passed**)

---

## 1. Authentication & Security Policy

All protected endpoints require a verified Supabase JWT access token sent via HTTP header:
```http
Authorization: Bearer <supabase_access_token>
```
* **Unauthenticated requests** receive `401 Unauthorized` (`{ success: false, message: "Token required" }`).
* **Unauthorized roles** receive `403 Forbidden` (`{ success: false, message: "Forbidden" }`).
* **Privileged operations** are executed via database RPCs (`reserve_vibepass_order`, `complete_vibepass_demo_payment`, `check_in_vibepass_ticket`) with strict caller verification (`auth.uid() = p_actor_user_id`).
* All user identities (`user_id`) are derived server-side from the verified token; client payload user IDs are never trusted.

---

## 2. API Endpoints

### 2.1 Health Check & Public Endpoints
* **`GET /api/health`** (Public)
  * Returns `200 OK` with server status.
* **`GET /api/events`** (Public)
  * Returns list of published events with categories & ticket tiers.
* **`GET /api/events/:id`** (Public)
  * Details of a single published event.

---

### 2.2 Promo Codes (Attendee)
* **`POST /api/promos/validate`** (Attendee)
  * Validates code and derives authoritative server discount without trusting client calculations.
  * Rules:
    * `WELCOME20`: 20% discount. Enforced for the user's first booking only (rejects if user has any existing `demo_paid` or active `pending` bookings).
    * `WEEKEND10`: 10% discount. Enforced strictly for events on Saturday/Sunday in `Asia/Colombo` time zone. Single redemption per account.
* **`GET /api/promos/my-status`** (Attendee)
  * Returns account eligibility flags for WELCOME20 and WEEKEND10 without enumerating secret codes.

---

### 2.3 Orders & Booking (Attendee)
* **`POST /api/orders`** (Attendee)
  * Body: `{ tier_id, quantity, customer_name, customer_email, customer_phone, payment_method, promo_code?, idempotency_key? }`
  * Calls atomic database RPC `reserve_vibepass_order`.
  * Pessimistic row locking on `ticket_tiers` prevents race conditions and overselling.
  * Enforces `idempotency_key` (if provided, replaying returns existing order without duplicate stock decrement).
* **`GET /api/orders/my`** (Attendee)
  * Returns list of orders owned by caller.
* **`GET /api/orders/:id`** (Owner / Admin)
  * Returns order details. Scoped strictly to order owner or admin (rejects unauthorized users with `403 Forbidden`).

---

### 2.4 Demo Payments & Ticket Issuance (Owner / Admin)
* **`POST /api/payments/verify`** (Owner)
  * Strictly academic DEMO payment verification (`pending -> demo_paid`).
  * Calls transactional RPC `complete_vibepass_demo_payment`.
  * Generates exactly `quantity` unique 32-character cryptographic ticket hashes (`ticket_hash`) in `issued_tickets`.
  * **Idempotent:** Repeated calls return existing tickets without creating duplicates.
* **`GET /api/tickets/my`** (Attendee)
  * Returns attendee's issued tickets list with full event/tier details.
* **`POST /api/tickets/check-in`** (Admin / Organizer)
  * Validates ticket hash and updates `is_checked_in = true` atomically.
  * Rejects duplicate check-ins or concurrent re-entry with `409 Conflict`.

---

## 3. Database Migration & Handover
The complete SQL script for atomic row-locking, caller verification, and idempotent RPCs is located at:
👉 `docs/database/reserve_order_rpc.sql`

