import { readFileSync } from "fs";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

if (getApps().length === 0) {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (serviceAccount) {
    // Local dev: parse service account JSON from env var or file path
    try {
      const parsed = JSON.parse(serviceAccount);
      initializeApp({ credential: cert(parsed) });
    } catch {
      // Not valid JSON — treat as a file path, read and parse
      const fileContent = readFileSync(serviceAccount, "utf-8");
      const parsed = JSON.parse(fileContent);
      initializeApp({ credential: cert(parsed) });
    }
  } else {
    // Production (Firebase App Hosting): ADC is automatic
    initializeApp();
  }
}

export const db = getFirestore();
