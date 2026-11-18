# VibePass Backend API Specification & Contract

**Author:** Pasindu Gimhana (ICT24845) - Backend Developer  
**Status:** Completed & Tested (24 Automated Tests Passed)

---

## 1. Authentication & Security Policy

All protected endpoints require a Supabase JWT access token sent via HTTP header:
```http
Authorization: Bearer <supabase_access_token>
```
* **Unauthenticated requests** receive `401 Unauthorized` (`{ success: false, message: "Token required" }`).
* **Unauthorized roles** receive `403 Forbidden` (`{ success: false, message: "Forbidden" }`).
* All user identities (`user_id`) are derived server-side from the verified token; client payload user IDs are never trusted.

---

## 2. API Endpoints

### 2.1 Health Check
* **`GET /api/health`** (Public)
  * Response `200 OK`:
    ```json
    {
      "success": true,
      "message": "VibePass API running",
      "timestamp": "2026-11-18T10:30:00.000Z"
    }
    ```

---

### 2.2 Promo Codes

* **`POST /api/promos/validate`** (Attendee)
  * Request Body:
    ```json
    {
      "code": "WELCOME20",
      "tier_id": "97424619-9137-4d76-b636-224419adcb01",
      "quantity": 2
    }
    ```
  * Response `200 OK`:
    ```json
    {
      "success": true,
      "message": "Promo code is valid",
      "data": {
        "code": "WELCOME20",
        "promo_code_id": "...",
        "discount_percent": 20,
        "original_amount": 5000,
        "discount_amount": 1000,
        "final_amount": 4000
      }
    }
    ```
  * Business Rules:
    * `WELCOME20`: 20% discount. Valid for user's first booking only (no prior `demo_paid` orders).
    * `WEEKEND10`: 10% discount. Valid only for events occurring on Saturday/Sunday in `Asia/Colombo` time zone, and once per account.

* **`GET /api/promos/my-status`** (Attendee)
  * Returns eligibility flags for WELCOME20 and WEEKEND10.

---

### 2.3 Orders & Booking

* **`POST /api/orders`** (Attendee)
  * Request Body:
    ```json
    {
      "tier_id": "97424619-9137-4d76-b636-224419adcb01",
      "quantity": 2,
      "customer_name": "Kasun Perera",
      "customer_email": "kasun@example.com",
      "customer_phone": "0771234567",
      "payment_method": "credit_debit_card",
      "promo_code": "WELCOME20"
    }
    ```
  * Response `201 Created`:
    ```json
    {
      "success": true,
      "message": "Order created successfully. Pending demo payment.",
      "data": {
        "id": "order-uuid",
        "booking_reference": "VP-ABC123-D4E5",
        "tier_name": "General Admission",
        "quantity": 2,
        "total_amount": 4000,
        "payment_status": "pending",
        "payment_method": "credit_debit_card"
      }
    }
    ```

* **`GET /api/orders/my`** (Attendee)
  * Returns list of orders owned by caller.

* **`GET /api/orders/:id`** (Owner / Admin)
  * Returns order details. Rejects non-owners with `403 Forbidden`.

---

### 2.4 Demo Payment Verification & Tickets

* **`POST /api/payments/verify`** (Owner)
  * Strictly academic demo verification.
  * Request Body:
    ```json
    {
      "booking_reference": "VP-ABC123-D4E5"
    }
    ```
  * Idempotent Response `200 OK`:
    ```json
    {
      "success": true,
      "message": "Demo payment verified successfully. Tickets issued.",
      "data": {
        "order_id": "order-uuid",
        "booking_reference": "VP-ABC123-D4E5",
        "payment_status": "demo_paid",
        "tickets": [
          {
            "id": "ticket-uuid-1",
            "ticket_hash": "a1b2c3d4e5f6...",
            "is_checked_in": false
          }
        ]
      }
    }
    ```
  * Note: If called repeatedly for the same order, existing tickets are returned without creating duplicates.

* **`GET /api/tickets/my`** (Attendee)
  * Returns all issued tickets belonging to the authenticated attendee.

* **`POST /api/tickets/check-in`** (Admin / Organizer)
  * Validates and marks ticket as checked in. Rejects duplicate check-in with `409 Conflict`.
