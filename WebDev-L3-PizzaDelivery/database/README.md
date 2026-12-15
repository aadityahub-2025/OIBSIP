# PizzaChamber Firebase Database

This folder contains the Firebase project configuration, security rules, indexes,
and schema documentation. Firebase is the primary database for PizzaChamber.

## Services

- Firebase Authentication: customer and admin identity
- Cloud Firestore: products, orders, carts, favorites, rewards, inventory, and customers
- Cloud Storage: pizza images and customer profile images

## Local setup

```bash
npm install -g firebase-tools
firebase login
firebase use --add
cd database
firebase emulators:start
```

The emulator UI is available at `http://localhost:4000`.

## Deploy configuration

```bash
cd database
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Deploy rules only after reviewing them and configuring Firebase Authentication
custom claims for administrators.

## Admin access

Admin users must receive the custom claim:

```json
{
  "admin": true
}
```

Set this claim from a trusted backend environment. Never expose an admin service
account or allow a client to assign its own admin claim.

## Environment files

- `frontend/.env` contains Firebase web-app configuration.
- `backend/.env` contains Firebase Admin service-account values.

Both files are ignored by Git. Never commit credentials or service-account JSON.
