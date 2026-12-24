# RentCircle REST API Documentation

All endpoints return a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Human readable message",
  "data": { ... },
  "meta": { "page": 1, "per_page": 12, "total": 10, "pages": 1 }
}
```

Errors return `success: false`, `message`, and optional `errors` field with standard HTTP status codes (`400`, `401`, `403`, `404`, `409`, `413`, `422`, `429`, `500`).

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Body / Query | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `{ full_name, email, college_name, password, phone?, student_id?, role? }` | Register student (`customer` or `owner`), issue JWT pair |
| `POST` | `/api/auth/login` | Public | `{ email, password, remember_me? }` | Login with brute-force lockout protection |
| `POST` | `/api/auth/admin/login` | Public | `{ email, password }` | Administrator-only login |
| `POST` | `/api/auth/refresh` | Refresh JWT | — | Rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Optional JWT | `{ refresh_jti? }` | Revoke refresh token |
| `GET` | `/api/auth/me` | Access JWT | — | Get authenticated user profile |
| `POST` | `/api/auth/verify-email` | Public | `{ token }` | Verify email token |
| `POST` | `/api/auth/forgot-password` | Public | `{ email }` | Create 1-hour hashed password reset token |
| `POST` | `/api/auth/reset-password` | Public | `{ token, new_password }` | Reset password and revoke all refresh tokens |

---

## 2. Users, Verification, Wishlist, Messages (`/api/users`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/users/profile` | Access JWT | Fetch profile & latest verification record |
| `PUT` | `/api/users/profile` | Access JWT | Update name, phone, college, campus, bio |
| `GET` | `/api/users/verification` | Access JWT | Verification status & submission history |
| `POST` | `/api/users/verification` | Access JWT | Multipart form (`full_name, college_name, college_email, student_id, document`) |
| `GET` | `/api/users/wishlist` | Access JWT | List saved products |
| `POST` | `/api/users/wishlist/<product_id>` | Access JWT | Toggle wishlist status |
| `DELETE` | `/api/users/wishlist/<product_id>` | Access JWT | Remove product from wishlist |
| `GET` | `/api/users/saved-searches` | Access JWT | List saved searches |
| `POST` | `/api/users/saved-searches` | Access JWT | Save filter query |
| `DELETE` | `/api/users/saved-searches/<id>` | Access JWT | Delete saved search |
| `GET` | `/api/users/messages/conversations` | Access JWT | List chat threads with unread counts |
| `GET` | `/api/users/messages/<conversation_key>` | Access JWT | Fetch messages & mark read |
| `POST` | `/api/users/messages` | Access JWT | Send `{ receiver_id, product_id?, body }` |

---

## 3. Products & Categories (`/api/products`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products/categories` | Public | List active categories with product counts |
| `GET` | `/api/products/autocomplete?q=` | Public | Search suggestions across products & categories |
| `GET` | `/api/products` | Public | Filter approved items (`q, category, campus, condition, min_price, max_price, max_weekly, min_rating, verified_only, available_only, featured, sort, page, per_page`) |
| `GET` | `/api/products/mine` | Access JWT | Owner's listings (all statuses) |
| `GET` | `/api/products/<id>` | Public* | Product details, specs, reviews, booked ranges |
| `POST` | `/api/products/<id>/check-availability` | Public | Check date overlap & compute server quote |
| `POST` | `/api/products/upload-image` | Access JWT | Secure validated image upload (`image` multipart field) |
| `POST` | `/api/products` | Verified Student / Admin | Create listing (`draft` or `pending`) |
| `PUT` | `/api/products/<id>` | Owner / Admin | Update listing |
| `DELETE` | `/api/products/<id>` | Owner / Admin | Delete listing (blocked if active rentals exist) |
| `POST` | `/api/products/<id>/report` | Access JWT | Report suspicious listing |

---

## 4. Bookings (`/api/bookings`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/bookings` | Access JWT | Atomic booking creation with overlap lock & server pricing |
| `GET` | `/api/bookings/mine` | Access JWT | Renter's bookings |
| `GET` | `/api/bookings/requests` | Access JWT | Owner's incoming booking requests |
| `GET` | `/api/bookings/<id_or_code>` | Participant / Admin | Single booking details |
| `POST` | `/api/bookings/<id>/action` | Role-checked | `{ action: "accept"|"reject"|"start"|"request_return"|"complete"|"cancel", reason? }` |
| `POST` | `/api/bookings/<id>/extend` | Renter | Request end date extension |

---

## 5. Payments (`/api/payments`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/payments/create-order` | Renter / Admin | Create server-priced order |
| `POST` | `/api/payments/verify` | Renter / Admin | Verify HMAC-SHA256 signature & confirm booking atomically |
| `GET` | `/api/payments/history` | Access JWT | User payment history |
| `POST` | `/api/payments/<id>/refund` | Admin | Process full or partial refund |

---

## 6. Reviews & Notifications

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/reviews/product/<product_id>` | Public | List reviews for a product |
| `GET` | `/api/reviews/mine` | Access JWT | Reviews written by current user |
| `POST` | `/api/reviews` | Completed Participant | Create review (no duplicates, only after completion) |
| `GET` | `/api/notifications` | Access JWT | Recent notifications + unread count |
| `POST` | `/api/notifications/<id>/read` | Access JWT | Mark notification read |
| `POST` | `/api/notifications/read-all` | Access JWT | Mark all read |

---

## 7. Dashboards & Admin Portal

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/dashboards/student` | Access JWT | Live renter & lender stats, listings, requests, rentals |
| `GET` | `/api/dashboards/admin` | Admin | Live platform aggregates, charts & recent logs |
| `GET` | `/api/admin/verifications` | Admin | List student ID verification submissions |
| `GET` | `/api/admin/verifications/<id>/document` | Admin | Download private student ID document |
| `POST` | `/api/admin/verifications/<id>/review` | Admin | `{ decision: "approved"|"rejected"|"info_requested", feedback? }` |
| `GET` | `/api/admin/products` | Admin | All listings across statuses |
| `POST` | `/api/admin/products/<id>/review` | Admin | Approve, reject, request changes, or suspend |
| `GET` | `/api/admin/users` | Admin | List/search users |
| `POST` | `/api/admin/users/<id>/suspend` | Admin | Suspend or restore account |
| `GET` | `/api/admin/bookings` | Admin | All platform bookings |
| `GET` | `/api/admin/payments` | Admin | All transactions |
| `GET` | `/api/admin/complaints` | Admin | List complaints & disputes |
| `POST` | `/api/admin/complaints/<id>/resolve` | Admin | Update complaint status & notes |
| `POST/PUT/DELETE` | `/api/admin/categories` | Admin | Manage marketplace categories |
| `GET` | `/api/admin/logs` | Admin | Audit log trail |
