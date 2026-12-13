# ApnaMart - Multi-seller E-Commerce Marketplace (MERN)

Amazon-style marketplace for Pakistan: customers shop in **PKR**, **sellers** open their own store and manage products, orders, inventory and payouts, and every order gets a **tracking ID**.

## Features
- **Shopping:** browse/search/filter, persistent guest cart, coupons, and direct guest checkout by sandbox card or COD. Customer account creation is disabled; existing accounts can still sign in.
- **Seller Center (`/seller`):** seller applications require CNIC front/back, a selfie, and a Rs. 200 JazzCash transaction reference. The superadmin verifies the fee and documents before activating the store. Sellers can manage products, orders, inventory and wallet payouts.
- **Money flow:** the full paid order total is credited to its seller with no platform sale commission or withdrawal fee. COD is credited on delivery. Cancel/refund reverses the credit. Withdrawals remain simulated in this demo.
- **Admin:** the authenticated superadmin can manage the store, sellers (review KYC and fee references, approve or suspend), products, orders, users, coupons, payments, inventory, suppliers, purchase orders and reports. The owner console has no public navigation link.
- Roles: superadmin, admin, inventory_manager, seller, customer. JWT auth, bcrypt, atomic stock updates, audit log, real-time notifications (Socket.io).

> **Honest note:** payments, card charging and seller payouts run in a **sandbox/simulated ledger**. No real money moves and no JazzCash/Easypaisa/bank API is called. Cards store only brand + last 4 digits + expiry. Integrating real gateways (e.g. JazzCash / Easypaisa merchant APIs, Stripe, PayFast) requires merchant accounts and is the next step for production.

Seller fee submissions are also manual in this demo: the website displays the configured JazzCash payee and stores a transaction reference, but cannot verify or transfer funds. Only the superadmin can review/approve sellers after checking the payment and KYC documents. KYC images are AES-256-GCM encrypted in `backend/private-kyc/`; keep that directory private and persistent, back it up securely, and retain the same `KYC_ENCRYPTION_KEY` for decryption. Deleting a user also deletes their KYC files. Set a random JWT secret (at least 32 characters), the fee payee variables, a 64-character hex encryption key, and unique 12+ character seed passwords in `backend/.env`; never commit that file. Seed account passwords are not displayed in the UI or logs.

## Run locally
Terminal 1 (backend):
```
cd backend
npm install
copy .env.example .env      # then set MONGO_URI (local or Atlas)
                            # configure JWT_SECRET, fee payee, KYC_ENCRYPTION_KEY, and distinct seed passwords
npm run seed                # clears the DB and loads demo data
npm run dev                 # http://localhost:5000
```
Terminal 2 (frontend):
```
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

## Seeded demo account emails
| Role | Email |
|---|---|
| Customer | customer@apnamart.com |
| Seller (Al-Noor Electronics) | seller@apnamart.com |
| Seller (Bazaar Fashion House) | seller2@apnamart.com |
| Seller (Ghar Ka Saman) | seller3@apnamart.com |
| Admin | admin@apnamart.com |
| Inventory manager | manager@apnamart.com |

Seeded account passwords are configured privately in `backend/.env`; the application does not expose or prefill them. The superadmin account is intentionally omitted from the public demo account list.
Coupons: `WELCOME10` (10%, min Rs 2,000), `SAVE500` (Rs 500 off, min Rs 5,000). Test card: `4242 4242 4242 4242`, any future expiry.

## Docs
`docs/API.md`, `docs/ARCHITECTURE.md`, Postman: `docs/ApnaMart.postman_collection.json`.
