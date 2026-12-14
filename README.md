<div align="center">

# 🍕 PizzaChamber

**Full-Stack Pizza Delivery, 3D Custom Builder & Real-Time Inventory Platform**

<p>
  <a href="https://pizzachamber.netlify.app">
    <img src="https://img.shields.io/badge/🚀_LIVE_DEMO-Visit_PizzaChamber-f97316?style=for-the-badge&logoColor=white" alt="Live Demo" />
  </a>
</p>

<p>
  <a href="https://pizzachamber.onrender.com/api/health">
    <img src="https://img.shields.io/badge/⚙️_BACKEND_API-Render_Live-46E3B7?style=flat-square" alt="Backend API" />
  </a>
  <a href="https://github.com/aadityahub-2025/PizzaChamber">
    <img src="https://img.shields.io/badge/📂_SOURCE_CODE-GitHub-181717?style=flat-square&logo=github" alt="Source Code" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-22+-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-4-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Firebase-Auth_%26_Admin-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Firestore-NoSQL-FFA611?style=flat-square&logo=firebase&logoColor=black" alt="Cloud Firestore" />
  <img src="https://img.shields.io/badge/Razorpay-Test_Mode-0C2451?style=flat-square&logo=razorpay&logoColor=white" alt="Razorpay" />
</p>

</div>

---

## 🌐 Live Deployment

| Service | Link | Notes |
| :--- | :--- | :--- |
| 🚀 **Live Demo (Frontend)** | **[https://pizzachamber.netlify.app](https://pizzachamber.netlify.app)** | Deployed on Netlify with SPA routing (`netlify.toml`) |
| ⚙️ **Backend API** | **[https://pizzachamber.onrender.com](https://pizzachamber.onrender.com)** | Health check: [`/api/health`](https://pizzachamber.onrender.com/api/health) *(Render free tier may take ~30s on cold start)* |
| 📂 **Source Code** | **[github.com/aadityahub-2025/PizzaChamber](https://github.com/aadityahub-2025/PizzaChamber)** | Full-stack monorepo (`frontend/`, `backend/`, `database/`) |

---

## 📖 About the Project

**PizzaChamber** is a production-deployed full-stack pizza ordering, custom pizza building, and kitchen inventory management platform with separate **Customer** and **Administrator** workflows.

Customers can browse signature pizzas and combos, assemble custom pizzas in an interactive 3D builder, verify their email, pay via **Razorpay Test Mode** or **Cash on Delivery (COD)**, and track live order progress. On the operations side, administrators manage incoming orders, menu items, customer accounts, and 22-ingredient stock levels backed by **atomic Firestore transactions**, **server-side pricing & signature verification**, and **automated low-stock email alerts**.

---

## ✨ Features

### 🍕 Customer Features
- **Firebase Authentication & Email Verification:** Registration with `sendEmailVerification`, JWT/ID token login, "Remember Me" persistence, and password reset emails.
- **Pizza Catalog & Discovery:** 8 curated pizzas and combos with instant search, category filters, price caps, sorting, and accessible product details modals.
- **Interactive 3D Custom Pizza Builder:** 5-step builder (**5 bases, 5 sauces, 4 cheeses, 8 multi-select vegetables**) with live pricing, 4-topping offer discount, and React Three Fiber 3D preview + WebGL/reduced-motion fallback.
- **Cart & Secure Checkout:** Persistent shopping cart, order summary breakdown, verified-email enforcement, **Razorpay Test Mode** checkout (server-verified HMAC-SHA256 signatures), and **Cash on Delivery**.
- **Customer Dashboard & Order Tracking:** Live 5-second polling order tracker (`Order Received` → `In Kitchen` → `Sent to Delivery` → `Delivered`), order history, favorites, rewards progress, and profile settings.

### 🛠️ Admin Features
- **Separate Role-Based Admin Portal (`/admin`):** Isolated from customer registration and protected by Firebase `{ admin: true }` custom claims plus backend `requireAdmin` middleware.
- **Order Management Panel:** View all customer orders with payment status and update fulfillment stages in real time.
- **Product & 22-Ingredient Inventory Management:** Full menu CRUD and per-ingredient stock controls across bases, sauces, cheeses, and vegetables with configurable low-stock thresholds.
- **Atomic Inventory Deduction:** Confirmed orders automatically verify and decrement required ingredients inside a Firestore `runTransaction`, preventing overselling or negative stock.
- **Customer Management:** View customer order counts, lifetime spend, and toggle account status (`active` / `disabled`).
- **Automated Low-Stock Alerts:** Scheduled `node-cron` checks and Nodemailer HTML/text notifications to the admin email with cooldown protection when stock drops below threshold.

---

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router 7, Framer Motion, Lucide React, Three.js (`@react-three/fiber`, `@react-three/drei`) |
| **Backend** | Node.js (≥ 22.12), Express.js, Helmet, CORS, `dotenv`, `node-cron`, Nodemailer |
| **Database & Authentication** | Firebase Authentication, Cloud Firestore, Firebase Admin SDK, Firestore Security Rules & Composite Indexes |
| **Payment Gateway** | Razorpay Node SDK & Checkout (Test Mode with `crypto.timingSafeEqual` HMAC-SHA256 signature verification) |
| **Testing & Quality** | Vitest, Supertest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom, ESLint |
| **Deployment** | Netlify (Frontend), Render (Backend API), GitHub |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    User["Customer / Admin Browser<br/>(React + Vite on Netlify)"] -->|"Firebase Auth<br/>(Email/Password, ID Token)"| FBAuth["Firebase Authentication"]
    User -->|"REST API + Bearer ID Token"| API["Express.js Backend<br/>(Node.js on Render)"]
    User -->|"Test Checkout Modal"| RZPCheckout["Razorpay Checkout"]
    API -->|"verifyIdToken &<br/>custom claims (admin)"| FBAuth
    API -->|"Admin SDK Transactions<br/>(orders, inventory, users, pizzas)"| Firestore["Cloud Firestore<br/>(+ Security Rules & Indexes)"]
    API -->|"orders.create &<br/>HMAC-SHA256 verify"| RZPServer["Razorpay API<br/>(Test Mode)"]
    Cron["node-cron Scheduler"] -->|"Low-stock threshold check"| Firestore
    Cron -->|"Nodemailer SMTP Alert"| AdminMail["Admin Email Inbox"]
```

### Architecture & Stack Deviation (MongoDB → Firebase)
- **Original Level 3 Specification:** React.js, Node.js + Express.js, MongoDB + Mongoose, custom JWTs, Razorpay Test Mode, Nodemailer, and `node-cron`.
- **Implemented Project Stack:** React.js + Vite (`frontend/`), Node.js + Express.js (`backend/`), and **Firebase Authentication + Cloud Firestore + Firebase Admin SDK** (`database/`, `backend/config/firebaseAdmin.js`).
- **Security Equivalence Preserved:**
  - **JWT-based authorization:** Clients attach Firebase ID tokens (`Authorization: Bearer <token>`), verified on protected Express routes via `adminAuth.verifyIdToken(token)`.
  - **Role separation:** Admin privileges require the `{ admin: true }` custom claim assigned exclusively via CLI (`npm run set-admin -- <email>`), never through public registration.
  - **Transactional integrity:** Order creation, payment intent idempotency, and inventory deduction execute atomically inside `adminDb.runTransaction(...)`.

---

## 📁 Project Structure

```text
PizzaChamber/
├── backend/
│   ├── config/
│   │   └── firebaseAdmin.js          # Firebase Admin SDK initialization
│   ├── data/
│   │   └── catalogSeed.js            # 8 pizzas, categories, offers, builder options & 22 inventory items
│   ├── middleware/
│   │   └── auth.js                   # requireAuth, requireVerifiedEmail & requireAdmin
│   ├── routes/
│   │   ├── admin.js                  # Admin orders, inventory, products & customers APIs
│   │   ├── orders.js                 # COD order creation & user order history APIs
│   │   ├── payments.js               # Razorpay order creation & HMAC signature verification
│   │   ├── products.js               # Public pizza catalog & builder options endpoints
│   │   └── profile.js                # Authenticated customer profile read/update
│   ├── scripts/
│   │   ├── seedFirestore.js          # Idempotent Firestore catalog & inventory seed script
│   │   └── setAdminClaim.js          # Trusted CLI script to assign { admin: true } claim
│   ├── services/
│   │   ├── orderService.js           # Firestore transaction order creation & stock deduction
│   │   ├── pricingService.js         # Server-side pricing, taxes, delivery & offer calculation
│   │   ├── razorpayService.js        # Razorpay client wrapper & timing-safe signature check
│   │   └── stockAlertService.js      # node-cron low-stock checks & Nodemailer alerts
│   ├── test/
│   │   └── api.test.js               # Backend Vitest + Supertest integration suite
│   ├── utils/
│   │   └── httpError.js              # Structured HTTP error helper
│   ├── app.js                        # Express app factory (Helmet, CORS, routes, error handler)
│   ├── server.js                     # HTTP server & cron scheduler entrypoint
│   ├── .env.example
│   └── package.json
├── database/
│   ├── schema/
│   │   └── database-schema.md        # Firestore collection & field documentation
│   ├── firebase.json                 # Firebase rules, indexes & emulator configuration
│   ├── firestore.indexes.json        # Composite Firestore indexes
│   ├── firestore.rules               # Firestore security rules
│   ├── storage.rules                 # Firebase Storage rules
│   └── README.md
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── images/
│   │       └── hero-pizza.png
│   ├── src/
│   │   ├── components/               # auth/, common/, layout/, pizza/ (incl. Hero3D & PizzaScene)
│   │   ├── context/                  # AppContext & state management
│   │   ├── data/                     # Fallback catalog & builder option definitions
│   │   ├── hooks/                    # useApp & useModalAccessibility
│   │   ├── pages/                    # LandingPage, Menu, PizzaBuilder, Cart, Checkout, Dashboard, Admin, auth/
│   │   ├── services/                 # api.js, authErrors.js, firebase.js, razorpay.js
│   │   ├── test/                     # Vitest + Testing Library suite & mocks
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── README.md
│   └── vite.config.js
├── .gitignore
├── netlify.toml                      # Netlify build & SPA redirect configuration
└── README.md
```

---

## 🚀 Installation and Setup

### Prerequisites
- **Node.js `>= 22.12.0`** (or `^20.19.0`) and `npm`
- A **Firebase project** with Authentication (Email/Password) and Cloud Firestore enabled
- A **Razorpay** account with Test Mode API keys (`rzp_test_...`)
- *(Optional)* SMTP credentials (e.g., Gmail App Password or Mailtrap) for live low-stock admin email alerts

### 1. Clone the Repository
```bash
git clone https://github.com/aadityahub-2025/PizzaChamber.git
cd PizzaChamber
```

### 2. Configure Environment Variables

Copy the example files and fill in your own credentials locally (**never commit `.env` files or service-account JSON keys**):

- **Frontend (`frontend/.env` from `frontend/.env.example`):**
  - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
  - `VITE_API_BASE_URL=http://localhost:5000/api`

- **Backend (`backend/.env` from `backend/.env.example`):**
  - `PORT=5000`, `FRONTEND_URL=http://localhost:5173`
  - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (Test Mode keys)
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ADMIN_ALERT_EMAIL`
  - `LOW_STOCK_CRON=*/15 * * * *`, `LOW_STOCK_ALERT_COOLDOWN_MINUTES=360`

### 3. Install Dependencies, Seed Firestore & Assign Admin
```bash
# Backend setup
cd backend
npm install
npm run seed
npm run set-admin -- <verified-admin-email>

# Frontend setup
cd ../frontend
npm install
```

### 4. Run Locally
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm start

# Terminal 2 — Frontend App (http://localhost:5173)
cd frontend
npm run dev
```

### 5. Run Tests, Lint & Production Build
```bash
# Backend integration tests
cd backend && npm test

# Frontend ESLint, Vitest suite & Vite build
cd frontend && npm run lint && npm test && npm run build
```

See [database/README.md](database/README.md) and [database/schema/database-schema.md](database/schema/database-schema.md) for Firestore security rules, composite indexes, and schema details.

---

## 📸 Preview

Explore the full customer storefront, 3D pizza builder, Razorpay Test Mode checkout, live order tracking, and admin portal in the live deployment at **[https://pizzachamber.netlify.app](https://pizzachamber.netlify.app)**.

<div align="center">
  <img src="frontend/public/images/hero-pizza.png" alt="PizzaChamber Hero Artwork" width="720" />
</div>

---

<div align="center">

Built with ❤️ · **PizzaChamber** · [Live Demo](https://pizzachamber.netlify.app)

</div>
