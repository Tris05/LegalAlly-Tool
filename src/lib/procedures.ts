import { adminDb } from "@/lib/firebase-admin";
import { PROCEDURES_SEED_DATA } from "./procedures-data";

export async function seedProcedures(): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    console.log("Starting procedures database seeding...");
    
    // We can write documents in batches of 500 (Firestore batch limit)
    // We have 23 items, which easily fits in a single batch
    const batch = adminDb.batch();
    
    for (const proc of PROCEDURES_SEED_DATA) {
      const docRef = adminDb.collection("procedures").doc(proc.id);
      batch.set(docRef, proc);
    }
    
    await batch.commit();
    
    // Update metadata document
    await adminDb.collection("metadata").doc("procedures_sync").set({
      lastSeededAt: new Date().toISOString(),
      status: "success",
      totalCount: PROCEDURES_SEED_DATA.length
    }, { merge: true });
    
    console.log(`Procedures seeding completed. Total records seeded: ${PROCEDURES_SEED_DATA.length}`);
    return { success: true, count: PROCEDURES_SEED_DATA.length };
  } catch (error: any) {
    console.error("Procedures seeding failed:", error);
    try {
      await adminDb.collection("metadata").doc("procedures_sync").set({
        lastSeededAt: new Date().toISOString(),
        status: "failed",
        error: error.message || "Unknown error"
      }, { merge: true });
    } catch (dbErr) {
      console.error("Failed to write seeding error metadata:", dbErr);
    }
    return { success: false, count: 0, error: error.message };
  }
}

export async function isProceduresSeeded(): Promise<boolean> {
  try {
    const metaRef = adminDb.collection("metadata").doc("procedures_sync");
    const doc = await metaRef.get();
    if (!doc.exists) return false;
    return doc.data()?.status === "success";
  } catch (err) {
    console.error("Error checking procedures seed status:", err);
    return false;
  }
}
