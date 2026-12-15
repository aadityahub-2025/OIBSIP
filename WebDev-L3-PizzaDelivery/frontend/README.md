# PizzaChamber Frontend

Responsive pizza ordering and operations interface built with React, Vite, Tailwind CSS, Framer Motion, React Router, and React Three Fiber.

## Routes

- `/` — cinematic landing page with 3D hero and newsletter signup
- `/menu` — searchable, sortable, and filterable pizza & combo catalog
- `/build-pizza` — 5-step interactive 3D custom pizza builder
- `/cart` — persistent shopping cart
- `/checkout` — authenticated checkout supporting Razorpay Test Mode and Cash on Delivery
- `/login`, `/register`, `/forgot-password` — Firebase Authentication flows with email verification
- `/dashboard` — customer dashboard with rewards, profile settings, favorites, and 5s polling order tracker
- `/admin` — Firebase Admin claim-gated operations portal (orders, inventory thresholds, products, customers)

## Run Locally

```bash
npm install
npm run dev
```

Ensure `frontend/.env` has your `VITE_FIREBASE_*` keys and `VITE_API_BASE_URL=http://localhost:5000/api`, and start the Express server in `../backend`.

## Quality Checks

```bash
npm run lint
npm test
npm run build
```
