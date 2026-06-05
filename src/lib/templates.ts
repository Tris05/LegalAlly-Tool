import { adminDb } from "@/lib/firebase-admin";
import { LEGAL_TEMPLATES } from "./templates-data";

export async function seedTemplates(): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    console.log("Starting draft templates database seeding...");
    
    // Firestore batch limit is 500. We have 13 templates, easily fits in 1 batch.
    const batch = adminDb.batch();
    
    for (const temp of LEGAL_TEMPLATES) {
      const docRef = adminDb.collection("draft_templates").doc(temp.id);
      batch.set(docRef, temp);
    }
    
    await batch.commit();
    
    // Update metadata document
    await adminDb.collection("metadata").doc("templates_sync").set({
      lastSeededAt: new Date().toISOString(),
      status: "success",
      totalCount: LEGAL_TEMPLATES.length
    }, { merge: true });
    
    console.log(`Draft templates seeding completed. Total records seeded: ${LEGAL_TEMPLATES.length}`);
    return { success: true, count: LEGAL_TEMPLATES.length };
  } catch (error: any) {
    console.error("Draft templates seeding failed:", error);
    try {
      await adminDb.collection("metadata").doc("templates_sync").set({
        lastSeededAt: new Date().toISOString(),
        status: "failed",
        error: error.message || "Unknown error"
      }, { merge: true });
    } catch (dbErr) {
      console.error("Failed to write templates seeding error metadata:", dbErr);
    }
    return { success: false, count: 0, error: error.message };
  }
}

export async function isTemplatesSeeded(): Promise<boolean> {
  try {
    const metaRef = adminDb.collection("metadata").doc("templates_sync");
    const doc = await metaRef.get();
    if (!doc.exists) return false;
    return doc.data()?.status === "success";
  } catch (err) {
    console.error("Error checking draft templates seed status:", err);
    return false;
  }
}
