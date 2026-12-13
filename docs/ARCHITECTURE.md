# ApnaMart architecture

```
React (Vite)  ──Axios / REST──►  Express  ──Mongoose──►  MongoDB
     ▲                              │
     └────── Socket.io (JWT) ◄──────┘   real-time notifications
```

## Collections
users, products, categories, carts, orders, payments, reviews, wishlists, suppliers, purchaseorders, inventorylogs, coupons, notifications, warehouses (+ counters for invoice / PO numbers).

## Order lifecycle
`pending → confirmed → processing → shipped → delivered`, plus `cancelled` (from pending/confirmed/processing) and `refunded` (paid orders only).

1. **Place order** – validate items → validate coupon → atomic stock decrement per line (rollback on failure) → create order → InventoryLog (`out`) → low-stock alerts → notify customer/admins → clear cart.
2. **Card payment** – `/payments/verify` (server decides success) → order `paid` + `confirmed` + invoice number.
3. **Cancel / refund** – status change, payment marked refunded, stock returned once, InventoryLog (`in`).

## Inventory intelligence
* **Low-stock alert** – after every decrement, `stock <= lowStockThreshold` notifies inventory managers and admins; `0` raises an out-of-stock alert. Suggested reorder = refill to 3× threshold.
* **Forecast** – average daily sales over 30 days → days of stock left, predicted 30-day demand, `reorder = max(0, ceil(demand + threshold − stock))`, top-quartile sellers flagged fast-selling.
* **Recommendations** – related (same category/brand), frequently-bought-together (order co-occurrence), personalised (browsing history of last 30 viewed products + purchases).

## Roles
| Role | Access |
|---|---|
| superadmin | everything, role changes, user deletion |
| admin | products, orders, users, coupons, reports, payments, inventory |
| inventory_manager | inventory, suppliers, purchase orders, warehouses, slow-moving report |
| customer | shopping, orders, reviews, wishlist |

## Real-time
Sockets authenticate with the JWT and join `user:<id>` and `role:<role>` rooms. The `notification` event is emitted after the document is saved, so the bell badge and the database always agree.
