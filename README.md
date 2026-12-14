# PizzaChamber

Full-stack pizza ordering and inventory management platform built for the Level 3 assignment with React + Vite, Node.js + Express, Firebase Authentication & Cloud Firestore, Razorpay (Test Mode), `node-cron`, and Nodemailer.

## Architecture & Stack Deviation (MongoDB → Firebase)

- **Original Level 3 Guideline:** React.js, Node.js + Express.js, MongoDB + Mongoose, custom JWTs, Razorpay Test Mode, Nodemailer, and `node-cron`.
- **Implemented Project Stack:** React.js + Vite (`frontend/`), Node.js + Express.js (`backend/`), **Firebase Authentication + Cloud Firestore + Firebase Admin SDK** (`database/`, `backend/config/firebaseAdmin.js`), Razorpay Test Mode, `node-cron`, and Nodemailer.
- **Why Firebase replaced MongoDB:** Firebase was selected as the primary identity and database layer for this repository. Security-equivalent requirements are preserved:
  - **JWT-based authorization:** Clients send Firebase ID tokens (`Authorization: Bearer <token>`), verified on every protected Express route via `adminAuth.verifyIdToken(token)`.
  - **Role separation:** Admin access requires the `{ admin: true }` Firebase custom claim assigned strictly via CLI (`npm run set-admin -- <email>`), never through public registration.
  - **Transactional integrity:** Order confirmation and inventory deduction execute inside Firestore `adminDb.runTransaction(...)`.

## Project Structure

```text
pizzaChamber/
├── frontend/        React + Vite customer storefront, builder, checkout & admin UI
├── backend/         Express REST API, Firebase Admin SDK, Razorpay & cron stock alerts
├── database/        Firebase config, Firestore/Storage security rules, indexes & schema
├── docs/            Additional project documentation
├── netlify.toml     Frontend deployment configuration
└── README.md
```

## Setup & Running Locally

### 1. Environment Variables
- Copy `frontend/.env.example` to `frontend/.env` and populate your Firebase web app config and `VITE_API_BASE_URL=http://localhost:5000/api`.
- Copy `backend/.env.example` to `backend/.env` and populate:
  - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (Test Mode keys `rzp_test_...`)
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ADMIN_ALERT_EMAIL` (for low-stock email alerts)

Never commit `.env` files or Firebase service-account JSON credentials.

### 2. Seed Firestore & Assign Admin
```bash
cd backend
npm install
npm run seed
npm run set-admin -- <verified-admin-email>
```

### 3. Start Backend & Frontend
```bash
# Terminal 1 (Backend on http://localhost:5000)
cd backend
npm start

# Terminal 2 (Frontend on http://localhost:5173)
cd frontend
npm install
npm run dev
```

### 4. Verification Commands
```bash
# Backend integration tests
cd backend && npm test

# Frontend lint, tests, and production build
cd frontend && npm run lint && npm test && npm run build
```

See [database/README.md](database/README.md) and [database/schema/database-schema.md](database/schema/database-schema.md) before deploying Firestore rules and indexes.
