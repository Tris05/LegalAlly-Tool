import * as admin from "firebase-admin";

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
if (admin.apps.length === 0) {
  try {
    if (adminConfig.clientEmail && adminConfig.privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert(adminConfig as admin.ServiceAccount),
        storageBucket: `${adminConfig.projectId}.appspot.com`,
      });
    } else {
      // Fallback for build phase or development default credentials
      admin.initializeApp({
        projectId: adminConfig.projectId || "mock-project-id",
      });
    }
  } catch (error) {
    console.error("Firebase admin initialization error:", error);
  }
}

export const adminAuth = admin.auth();
export const adminDb = admin.firestore();
export const adminStorage = admin.storage();
export default admin;
