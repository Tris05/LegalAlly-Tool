import { adminDb } from "@/lib/firebase-admin";
import fs from "fs";
import path from "path";

// Helper to chunk arrays
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunked: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunked.push(array.slice(i, i + size));
  }
  return chunked;
}

export interface SyncProgress {
  status: "idle" | "seeding_acts" | "seeding_sections" | "enriching" | "completed" | "failed";
  progress: number;
  total: number;
  message: string;
  error?: string;
}

export async function getSyncStatus(): Promise<SyncProgress> {
  const doc = await adminDb.collection("metadata").doc("laws_sync").get();
  if (!doc.exists) {
    return { status: "idle", progress: 0, total: 0, message: "Sync has not been started yet." };
  }
  return doc.data() as SyncProgress;
}

export async function updateSyncStatus(status: Partial<SyncProgress>) {
  await adminDb.collection("metadata").doc("laws_sync").set(
    {
      ...status,
      updatedAt: new Date().toISOString()
    },
    { merge: true }
  );
}

export async function seedActs(): Promise<number> {
  const filePath = path.join(process.cwd(), "data", "all_acts.json");
  if (!fs.existsSync(filePath)) {
    throw new Error(`Acts source file not found at ${filePath}`);
  }

  const rawData = fs.readFileSync(filePath, "utf8");
  const acts = JSON.parse(rawData) as any[];
  console.log(`Loaded ${acts.length} acts from JSON.`);

  await updateSyncStatus({
    status: "seeding_acts",
    progress: 0,
    total: acts.length,
    message: "Writing acts to database..."
  });

  const chunks = chunkArray(acts, 500);
  let count = 0;

  for (const chunk of chunks) {
    const batch = adminDb.batch();
    for (const act of chunk) {
      const actId = act._id || act.act_id || `act_${Math.random().toString(36).substr(2, 9)}`;
      const docRef = adminDb.collection("acts").doc(actId);
      
      // Clean and map act details
      batch.set(docRef, {
        act_id: actId,
        title: act.title || "Untitled Act",
        act_id_original: act.act_id_original || "",
        enactment_date: act.enactment_date || "",
        description: typeof act.description === "string" ? act.description : JSON.stringify(act.description) || ""
      }, { merge: true });
    }
    await batch.commit();
    count += chunk.length;
    await updateSyncStatus({ progress: count, message: `Seeded ${count} of ${acts.length} acts.` });
  }

  return count;
}

export async function seedSections(): Promise<number> {
  const filePath = path.join(process.cwd(), "data", "all_sections.json");
  if (!fs.existsSync(filePath)) {
    throw new Error(`Sections source file not found at ${filePath}`);
  }

  const rawData = fs.readFileSync(filePath, "utf8");
  const sections = JSON.parse(rawData) as any[];
  console.log(`Loaded ${sections.length} sections from JSON.`);

  await updateSyncStatus({
    status: "seeding_sections",
    progress: 0,
    total: sections.length,
    message: "Writing sections to database..."
  });

  const chunks = chunkArray(sections, 500);
  let count = 0;

  for (const chunk of chunks) {
    const batch = adminDb.batch();
    for (const sec of chunk) {
      const secId = sec._id || sec.section_id || `sec_${Math.random().toString(36).substr(2, 9)}`;
      const docRef = adminDb.collection("sections").doc(secId);

      // Clean and normalize sections data
      batch.set(docRef, {
        section_id: secId,
        act_id: sec.act_id || "unknown_act",
        act_title: sec.act_title || "Unknown Act",
        container_type: sec.container_type || "none",
        container_id: sec.container_id || "ROOT",
        container_title: sec.container_title || "",
        section_number: sec.section_number || "0",
        section_title: sec.section_title || "Untitled Section",
        original_text: sec.original_text || "",
        isEnriched: false
      }, { merge: true });
    }
    await batch.commit();
    count += chunk.length;
    await updateSyncStatus({ progress: count, message: `Seeded ${count} of ${sections.length} sections.` });
  }

  return count;
}
