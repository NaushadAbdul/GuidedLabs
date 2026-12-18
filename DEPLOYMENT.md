# Firebase Setup & Live Deployment Guide

## Current Project Provisioned
- **Firebase Project ID**: `amrita-sai-codequest-2026`
- **Firebase Authentication**: Enabled (`emailPassword` provider active)
- **Web SDK Keys**: Already configured in `.env.local`
- **Firestore Security Rules**: Compiled & ready in [`firestore.rules`](firestore.rules)

---

## Remaining 2-Minute Console Steps
1. **Enable & Create Cloud Firestore**:
   - Visit: https://console.firebase.google.com/project/amrita-sai-codequest-2026/firestore
   - Click **Create database** -> choose **Standard edition** -> select region **`asia-south1` (Mumbai)** -> **Start in production mode**.
   - Then deploy our security rules & indexes from your terminal:
     ```bash
     npx -y firebase-tools@latest deploy --only firestore --project amrita-sai-codequest-2026
     ```
2. **Download Firebase Admin Service Account Key** *(required for server-verified HttpOnly sessions & XP/certificate writes)*:
   - Visit: https://console.firebase.google.com/project/amrita-sai-codequest-2026/settings/serviceaccounts/adminsdk
   - Click **Generate new private key** -> download the JSON file (keep it outside git!).
   - Either set `GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json` in `.env.local`, OR copy `client_email` and `private_key` into `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` in `.env.local`.
3. **Verify Everything**:
   ```bash
   npm run verify:setup
   npm run build
   npm start
   ```
