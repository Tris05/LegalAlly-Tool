import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const getDecryptedPrivateKey = () => {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!privateKey) return undefined;
  // Handle newline characters in private key
  return privateKey.replace(/\\n/g, "\n");
};

const adminConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: getDecryptedPrivateKey(),
};

// Initialize Firebase Admin
if (getApps().length === 0) {
  try {
    if (adminConfig.clientEmail && adminConfig.privateKey) {
      initializeApp({
        credential: cert(adminConfig),
        storageBucket: `${adminConfig.projectId}.appspot.com`,
      });
    } else {
      // Fallback for build phase or development default credentials
      initializeApp({
        projectId: adminConfig.projectId || "mock-project-id",
      });
    }
  } catch (error) {
    console.error("Firebase admin initialization error:", error);
  }
}

export const adminAuth = getAuth();
export const adminDb = getFirestore();
export const adminStorage = getStorage();

