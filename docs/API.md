# SmartCart API Contract (shared by backend + frontend)

Base URL: `http://localhost:5000/api`  (frontend env: `VITE_API_URL`, default `http://localhost:5000/api`)
Auth: `Authorization: Bearer <JWT>`. Responses are JSON. Errors: `{ "message": "..." }` with proper HTTP status.
Roles: `superadmin`, `admin`, `inventory_manager`, `customer`.
Role helper: "staff" = superadmin|admin|inventory_manager. "adminOnly" = superadmin|admin. "invOnly" = superadmin|admin|inventory_manager.

Login response: `{ token, user: { _id, name, email, role } }`

## Auth
- POST /auth/register -> 410; public customer account creation is disabled. Use guest checkout.
- POST /auth/login {email,password}
- GET  /auth/me (auth)
- PUT  /auth/profile (auth) {name, phone, address}
- PUT  /auth/password (auth) {currentPassword, newPassword, confirmPassword}; requires 12+ characters, no more than 72 UTF-8 bytes, and at least 3 character types; rotates the current session token and invalidates older sessions.

## Users (adminOnly; role changes superadmin only)
- GET /users?role=&search=
- PUT /users/:id/role {role}   (superadmin)
- PUT /users/:id/status {isActive}
- DELETE /users/:id (superadmin)

## Categories
- GET /categories (public) -> [{_id,name,slug,parent(null|id),description}]
- POST /categories, PUT /categories/:id, DELETE /categories/:id (adminOnly) body {name,parent,description}

## Products
- GET /products (public) query: search, category, brand, minPrice, maxPrice, minRating, sort(price_asc|price_desc|rating|newest), page, limit -> `{ products, page, pages, total }`
- GET /products/brands (public) -> [string]
- GET /products/:id (public) -> product (also records view in browsing history if auth)
- GET /products/:id/recommendations (public) -> related + frequently-bought-together: `{ related:[product], frequentlyBought:[product] }`
- POST/PUT/DELETE /products (adminOnly / invOnly for POST,PUT) fields: name, description, price, costPrice, category, brand, stock, sku, lowStockThreshold, images[], expiryDate, warehouse, supplier, isActive. Image upload: multipart field `images` optional via Cloudinary if configured else accepts URL strings in body.
- Product doc also has: ratings (avg), numReviews, reservedStock(not needed), soldCount.
- GET /products/recommended/me (auth) -> personalized [product] based on history + purchases

## Cart
- Guests use a browser-local cart; it is sent as product IDs and quantities to `/orders/guest`. Prices are always looked up by the server.
- GET /cart (auth) -> { items:[{product:{...populated}, quantity}] }
- POST /cart (auth) {productId, quantity} (adds/increments)
- PUT /cart/:productId (auth) {quantity}
- DELETE /cart/:productId (auth)
- DELETE /cart (auth, clear)

## Wishlist (auth)
- GET /wishlist -> [product]
- POST /wishlist/:productId (toggle) -> { wishlisted: bool }

## Coupons
- POST /coupons/validate (public, rate-limited) {code, subtotal} -> { code, discountAmount, type, value }
- GET/POST/PUT/DELETE /coupons (adminOnly) fields: code,type(percent|fixed),value,minOrderAmount,maxDiscount,expiresAt,usageLimit,usedCount,isActive

## Orders
- POST /orders (auth) {items:[{product,quantity}] (optional; default cart), shippingAddress:{fullName,phone,address,city,postalCode,country}, paymentMethod('card'|'cod'), couponCode}
  - Stock decrement ATOMIC (findOneAndUpdate with stock>=qty), creates InventoryLog (type 'out'), low-stock alerts, order confirmation notification, clears cart.
  - Returns order. status 'pending'. Card payments: payment record created pending; verify via /payments/verify.
- POST /orders/guest (public, rate-limited) {items:[{product,quantity}], shippingAddress:{fullName,phone,email?,address,city,postalCode,country}, paymentMethod('card'|'cod'), couponCode}
  - Prices and stock are validated server-side. Returns `{ groupId, orders[], order, totalPrice, guestAccessToken }`; only a SHA-256 hash of the high-entropy token is stored. Keep the token private to retry a sandbox card payment.
- GET /orders/my (auth) -> own orders
- GET /orders (staff) query status,page,limit -> { orders, page, pages, total }
- GET /orders/:id (owner or staff)
- GET /orders/:id/invoice (owner or staff) -> { invoiceNumber, order, issuedAt }
- PUT /orders/:id/status (adminOnly) {status, trackingNumber?}. Flow: pending->confirmed->processing->shipped->delivered. Also cancelled, refunded.
- PUT /orders/:id/cancel (owner if pending/confirmed, or admin) -> restores stock (InventoryLog type 'in', reason 'order_cancelled'), status 'cancelled'
- POST /orders/:id/refund (adminOnly) {reason} -> status 'refunded', payment refunded, stock restored if not delivered
- Order fields: _id, user, items[{product,name,image,price,quantity}], shippingAddress, paymentMethod, paymentStatus('pending'|'paid'|'failed'|'refunded'), itemsPrice, discount, shippingPrice, totalPrice, couponCode, status, statusHistory[{status,date}], trackingNumber, invoiceNumber, createdAt

## Payments (sandbox simulation)
- POST /payments/create-intent (auth) {orderId} -> { paymentId, clientSecret }
- POST /payments/verify (auth) {orderId, cardNumber (last4 used), simulate:'success'|'fail'} -> server verifies, marks order paid + status confirmed, notification
- POST /payments/verify-guest (public, rate-limited) {groupId,guestAccessToken,cardNumber,simulate}; the token authorizes payment only for that guest checkout. Guest cards are never saved.
- GET /payments (adminOnly)

## Reviews
- GET /reviews/product/:productId (public)
- POST /reviews (auth) {product, rating, comment} (one per user per product; updates product avg rating)
- DELETE /reviews/:id (owner or adminOnly)

## Suppliers (invOnly)
- GET/POST /suppliers, GET/PUT/DELETE /suppliers/:id  fields: name, contactPerson, email, phone, address, company, isActive
- GET /suppliers/:id/history -> purchase orders of supplier + payment records
- POST /suppliers/:id/payments {amount, method, note, purchaseOrder?}
- GET /suppliers/reports/stock -> supplier-wise stock [{supplier, totalProducts, totalUnits, totalValue}]

## Purchase Orders (invOnly)
- GET /purchase-orders, POST /purchase-orders {supplier, items:[{product, quantity, unitCost}], expectedDate, notes}
- PUT /purchase-orders/:id/receive -> stock IN atomically, InventoryLog type 'in' reason 'purchase', status 'received'
- PUT /purchase-orders/:id/cancel

## Inventory (invOnly)
- GET /inventory -> products with stock, threshold, status('ok'|'low'|'out'), warehouse, expiryDate
- GET /inventory/logs?product=&type=&from=&to=&page= -> { logs, page, pages, total }
- POST /inventory/adjust {product, quantity (positive=in, negative=out), reason, type:'adjustment'}
- GET /inventory/low-stock -> [{product, stock, threshold, suggestedReorderQty}]
- GET /inventory/expiring?days=30
- GET /inventory/movement-report?from=&to= -> [{product, totalIn, totalOut}]
- GET /inventory/predictions -> [{product, avgDailySales, daysOfStockLeft, predictedDemand30d, reorderSuggestion, fastSelling}]
- Warehouses: GET/POST /warehouses (invOnly) {name, location, capacity}

## Analytics (adminOnly; inventory managers may read /analytics/slow-moving)
- GET /analytics/dashboard -> { totalRevenue, totalOrders, totalProducts, totalCustomers, pendingOrders, bestSelling:[{product,name,sold,revenue}], monthlySales:[{month:'2026-01', revenue, orders}] }
- GET /analytics/sales?period=daily|weekly|monthly -> [{label, revenue, orders}]
- GET /analytics/profitable -> [{name, profit, revenue, sold}]
- GET /analytics/slow-moving -> [{name, stock, sold30d}]
- GET /analytics/comparison -> { currentMonth, previousMonth, changePercent }

## Notifications (auth)
- GET /notifications -> [{_id,title,message,type,isRead,link,createdAt}] (user's own + role broadcast)
- PUT /notifications/:id/read ; PUT /notifications/read-all

## Socket.io
Client connects to `http://localhost:5000` with `auth: { token }`. Server joins socket to room `user:<id>` and `role:<role>`.
Event `notification` (payload = notification doc) emitted to relevant users/roles (new order -> role:admin; low stock -> role:inventory_manager & role:admin; order status -> user).

## Seed
`npm run seed` creates demo users, categories, ~24 products, suppliers, coupon `WELCOME10`, and sample orders. Every seeded user requires a separate private `SEED_*_PASSWORD` (12+ characters) in `backend/.env`; passwords are neither logged nor displayed in the UI.


---
# ApnaMart marketplace endpoints

All prices are in PKR. Orders are split **one order per seller**; each order has a unique `trackingId` (`AM-XXXXXXXXXX`).

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | /auth/seller-fee | public | configured Rs. 200 JazzCash payee details (manual/sandbox only) |
| POST | /auth/register-seller | public, multipart | name, email, password (12+ chars), storeName, phone (03XXXXXXXXX), city, feePaymentReference, cnicFront, cnicBack, selfie; optional address, description. KYC files are encrypted at rest and not served from public uploads. New sellers remain pending until superadmin verification. |
| GET/POST | /payment-methods | customer: cards, seller: jazzcash/easypaisa/bank | only brand+last4+expiry stored for cards; accounts masked in responses |
| PUT | /payment-methods/:id/default | owner | |
| DELETE | /payment-methods/:id | owner | |
| POST | /orders | signed-in customer | returns `{ groupId, orders[], order, totalPrice }` |
| POST | /orders/guest | public, rate-limited | Requires items and shipping details; returns a private guest payment token |
| POST | /payments/create-intent | customer | `{ groupId }` or `{ orderId }` |
| POST | /payments/verify | signed-in customer | `{ groupId|orderId, paymentMethodId | cardNumber, cardHolder, expiry, saveCard, simulate }`; on success the full order total is credited to the seller wallet, with no sale commission |
| POST | /payments/verify-guest | public, rate-limited | `{ groupId, guestAccessToken, cardNumber, simulate }`; sandbox only, no saved card |
| GET | /track/:trackingId | public | status, history, courier, items (no personal data) |
| GET | /stores/:id | public | store page data; products via `/products?seller=:id` |
| GET/PUT | /seller/profile | seller | store profile |
| GET | /seller/dashboard | seller | revenue, earnings, wallet, charts |
| GET | /seller/products | seller | own listings (create/update/delete via /products) |
| GET | /seller/orders | seller | filters: status, search (tracking ID), page |
| PUT | /seller/orders/:id/status | seller | `{ status, courier, trackingNumber }` |
| PUT | /seller/orders/:id/cancel | seller | until shipped |
| POST | /seller/inventory/adjust | seller | `{ product, quantity, reason }` |
| GET | /seller/inventory, /inventory/logs, /inventory/low-stock, /inventory/predictions | seller | |
| GET | /seller/wallet | seller | balance, totals, transactions |
| POST | /seller/wallet/withdraw | seller | `{ amount, methodId }`, any positive amount up to the balance (simulated payout, no fee) |
| GET | /admin/sellers | superadmin | |
| GET | /admin/sellers/:id/kyc/:documentType | superadmin | `cnicFront`, `cnicBack` or `selfie`; authenticated, no-store response |
| PUT | /admin/sellers/:id/approve | superadmin | manually verifies the submitted fee reference and KYC, then activates the seller |
| PUT | /admin/sellers/:id/status | superadmin | `{ status: active|suspended }` |

Seller fee verification and payouts are not live JazzCash operations; the demo only stores references and simulates wallet/payout ledger entries. Keep a random 32+ character `JWT_SECRET`, 64-hex `KYC_ENCRYPTION_KEY`, JazzCash payee settings, and unique seed passwords in the ignored backend `.env` file. Do not lose the encryption key or expose `backend/private-kyc/`.

Shipping: free when (subtotal - discount) >= Rs 5,000, else Rs 250 per seller parcel. No sale commission is deducted.
