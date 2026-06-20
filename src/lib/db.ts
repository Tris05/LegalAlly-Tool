import fs from "fs";
import path from "path";
import { adminDb } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

// In-Memory cache for local mode
let cachedActs: any[] | null = null;
let cachedSections: any[] | null = null;
let cachedEnrichments: Record<string, any> | null = null;
let cachedEnrichmentsMtime: number = 0;

const ENRICHMENT_FILE = path.join(process.cwd(), "data", "sections_enrichment.json");
const SYNC_STATUS_FILE = path.join(process.cwd(), "data", "laws_sync_status.json");

// Helper to check if local db mode is active
export function isLocalDbActive(): boolean {
  return process.env.USE_LOCAL_DB === "true";
}

// Load enrichments from disk
function loadLocalEnrichments(): Record<string, any> {
  if (fs.existsSync(ENRICHMENT_FILE)) {
    try {
      const stat = fs.statSync(ENRICHMENT_FILE);
      if (!cachedEnrichments || stat.mtimeMs > cachedEnrichmentsMtime) {
        const content = fs.readFileSync(ENRICHMENT_FILE, "utf8");
        cachedEnrichments = JSON.parse(content);
        cachedEnrichmentsMtime = stat.mtimeMs;
      }
    } catch (e) {
      console.error("Failed to parse sections_enrichment.json, starting empty:", e);
      if (!cachedEnrichments) {
        cachedEnrichments = {};
      }
    }
  } else {
    cachedEnrichments = {};
    cachedEnrichmentsMtime = 0;
  }
  return cachedEnrichments!;
}

// Save enrichments to disk
function saveLocalEnrichments() {
  if (!cachedEnrichments) return;
  fs.writeFileSync(ENRICHMENT_FILE, JSON.stringify(cachedEnrichments, null, 2), "utf8");
  try {
    const stat = fs.statSync(ENRICHMENT_FILE);
    cachedEnrichmentsMtime = stat.mtimeMs;
  } catch (e) {
    cachedEnrichmentsMtime = Date.now();
  }
}

// Load acts from master JSON
function loadLocalActs(): any[] {
  if (cachedActs) return cachedActs;
  const actsFile = path.join(process.cwd(), "data", "all_acts.json");
  if (!fs.existsSync(actsFile)) {
    throw new Error(`Acts file not found at ${actsFile}`);
  }
  const raw = fs.readFileSync(actsFile, "utf8");
  cachedActs = JSON.parse(raw);
  // Normalize acts
  cachedActs = cachedActs!.map(act => ({
    act_id: act._id || act.act_id,
    title: act.title || "Untitled Act",
    act_id_original: act.act_id_original || "",
    enactment_date: act.enactment_date || "",
    description: typeof act.description === "string" ? act.description : JSON.stringify(act.description) || ""
  }));
  return cachedActs!;
}

// Load sections from master JSON
function loadLocalSections(): any[] {
  if (cachedSections) return cachedSections;
  const sectionsFile = path.join(process.cwd(), "data", "all_sections.json");
  if (!fs.existsSync(sectionsFile)) {
    throw new Error(`Sections file not found at ${sectionsFile}`);
  }
  const raw = fs.readFileSync(sectionsFile, "utf8");
  cachedSections = JSON.parse(raw);
  // Normalize sections
  cachedSections = cachedSections!.map(sec => ({
    section_id: sec._id || sec.section_id,
    act_id: sec.act_id || "unknown_act",
    act_title: sec.act_title || "Unknown Act",
    container_type: sec.container_type || "none",
    container_id: sec.container_id || "ROOT",
    container_title: sec.container_title || "",
    section_number: sec.section_number || "0",
    section_title: sec.section_title || "Untitled Section",
    original_text: sec.original_text || ""
  }));
  return cachedSections!;
}

// -------------------------------------------------------------
// Database Interfaces
// -------------------------------------------------------------

export interface Act {
  act_id: string;
  title: string;
  act_id_original: string;
  enactment_date: string;
  description: string;
  enrichedSectionCount?: number;
}

export interface LawSection {
  section_id: string;
  act_id: string;
  act_title: string;
  container_type: string;
  container_id: string;
  container_title: string;
  section_number: string;
  section_title: string;
  original_text: string;
  isEnriched: boolean;
  explanation?: string;
  example?: string;
  businessImpact?: string;
  keyTakeaways?: string[];
  importantTerms?: { term: string; meaning: string }[];
  failureCount?: number;
  lastError?: string;
  enrichedAt?: string;
}

export interface SyncProgress {
  status: "idle" | "seeding_acts" | "seeding_sections" | "enriching" | "completed" | "failed";
  progress: number;
  total: number;
  message: string;
  error?: string;
}

// -------------------------------------------------------------
// Database Functions (Acts)
// -------------------------------------------------------------

// Acts that are always shown at the top of the list, in order.
const PINNED_ACT_IDS = [
  "act_46_1950", // THE ARMY ACT, 1950
  "act_13_1855", // THE FATAL ACCIDENTS ACT, 1855
  "act_2_1882",  // THE INDIAN TRUSTS ACT, 1882
];

/** Sort acts so pinned ones come first (in declared order), then by enriched-section count desc, then alphabetically. */
function applyActSort(acts: any[], enrichedCounts: Record<string, number>): any[] {
  return [...acts].sort((a, b) => {
    const pinA = PINNED_ACT_IDS.indexOf(a.act_id);
    const pinB = PINNED_ACT_IDS.indexOf(b.act_id);

    // Both pinned — preserve declared order
    if (pinA !== -1 && pinB !== -1) return pinA - pinB;
    // Only a is pinned — a goes first
    if (pinA !== -1) return -1;
    // Only b is pinned — b goes first
    if (pinB !== -1) return 1;

    // Neither pinned — sort by enriched count desc, then alphabetically
    const countA = enrichedCounts[a.act_id] || 0;
    const countB = enrichedCounts[b.act_id] || 0;
    if (countA !== countB) return countB - countA;
    return (a.title || "").localeCompare(b.title || "");
  });
}

export async function getActs(): Promise<Act[]> {
  if (!isLocalDbActive()) {
    try {
      const snapshot = await adminDb.collection("acts").get();
      const acts = snapshot.docs.map((doc: any) => doc.data() as Act);
      
      // Count enriched sections per act in Firestore
      const enrichedCounts: Record<string, number> = {};
      try {
        const enrichedSecsSnapshot = await adminDb.collection("sections")
          .where("isEnriched", "==", true)
          .get();
        
        enrichedSecsSnapshot.docs.forEach((doc: any) => {
          const data = doc.data();
          if (data.act_id) {
            enrichedCounts[data.act_id] = (enrichedCounts[data.act_id] || 0) + 1;
          }
        });
      } catch (err) {
        console.error("Failed to query enriched sections for sorting acts in Firestore:", err);
      }

      const sorted = applyActSort(acts, enrichedCounts);
      // Attach enriched count to each act
      return sorted.map(a => ({ ...a, enrichedSectionCount: enrichedCounts[a.act_id] || 0 }));

    } catch (firestoreErr) {
      console.warn("Firestore acts retrieval failed. Falling back to local JSON database:", firestoreErr);
    }
  }

  const acts = loadLocalActs();
  const sections = loadLocalSections();
  const enrichments = loadLocalEnrichments();

  const enrichedCounts: Record<string, number> = {};
  for (const sec of sections) {
    const enriched = enrichments[sec.section_id] || {};
    if (enriched.isEnriched) {
      enrichedCounts[sec.act_id] = (enrichedCounts[sec.act_id] || 0) + 1;
    }
  }

  const sorted = applyActSort(acts, enrichedCounts);
  // Attach enriched count to each act
  return sorted.map((a: any) => ({ ...a, enrichedSectionCount: enrichedCounts[a.act_id] || 0 }));
}

// -------------------------------------------------------------
// Database Functions (Sections)
// -------------------------------------------------------------

// Helper to sort section numbers logically (e.g. Section 2, 2A, 10, etc.)
function parseSectionNumber(numStr: string) {
  const match = numStr.match(/^(\d+)(.*)$/);
  if (match) {
    return { num: parseInt(match[1], 10), suffix: match[2] };
  }
  return { num: 99999, suffix: numStr };
}

function sortSections(sections: LawSection[]) {
  sections.sort((a: LawSection, b: LawSection) => {
    // Sort by isEnriched first (true first)
    if (a.isEnriched !== b.isEnriched) {
      return a.isEnriched ? -1 : 1;
    }
    const aVal = parseSectionNumber(a.section_number || "0");
    const bVal = parseSectionNumber(b.section_number || "0");
    if (aVal.num !== bVal.num) {
      return aVal.num - bVal.num;
    }
    return aVal.suffix.localeCompare(bVal.suffix);
  });
}

export async function getSections(actId: string): Promise<LawSection[]> {
  if (!isLocalDbActive()) {
    try {
      const snapshot = await adminDb.collection("sections")
        .where("act_id", "==", actId)
        .get();
      const sections = snapshot.docs.map((doc: any) => doc.data() as LawSection);
      sortSections(sections);
      return sections;
    } catch (firestoreErr) {
      console.warn(`Firestore sections retrieval failed for act ${actId}. Falling back to local JSON database:`, firestoreErr);
    }
  }

  const allSecs = loadLocalSections();
  const enrichments = loadLocalEnrichments();
  const filtered = allSecs
    .filter(sec => sec.act_id === actId)
    .map(sec => {
      const enriched = enrichments[sec.section_id] || {};
      return {
        ...sec,
        isEnriched: !!enriched.isEnriched,
        ...enriched
      } as LawSection;
    });
  sortSections(filtered);
  return filtered;
}

export async function getSection(sectionId: string): Promise<LawSection | null> {
  if (!isLocalDbActive()) {
    try {
      const doc = await adminDb.collection("sections").doc(sectionId).get();
      if (doc.exists) {
        return doc.data() as LawSection;
      }
    } catch (firestoreErr) {
      console.warn(`Firestore section retrieval failed for ${sectionId}. Falling back to local JSON database:`, firestoreErr);
    }
  }

  const allSecs = loadLocalSections();
  const enrichments = loadLocalEnrichments();
  const found = allSecs.find(sec => sec.section_id === sectionId);
  if (!found) return null;
  const enriched = enrichments[sectionId] || {};
  return {
    ...found,
    isEnriched: !!enriched.isEnriched,
    ...enriched
  } as LawSection;
}

export async function getSectionsCompare(leftId: string, rightId: string): Promise<{ leftSection: LawSection; rightSection: LawSection } | null> {
  if (!isLocalDbActive()) {
    try {
      const [leftDoc, rightDoc] = await Promise.all([
        adminDb.collection("sections").doc(leftId).get(),
        adminDb.collection("sections").doc(rightId).get()
      ]);
      if (leftDoc.exists && rightDoc.exists) {
        return {
          leftSection: leftDoc.data() as LawSection,
          rightSection: rightDoc.data() as LawSection
        };
      }
    } catch (firestoreErr) {
      console.warn(`Firestore comparison retrieval failed for ${leftId} & ${rightId}. Falling back to local JSON database:`, firestoreErr);
    }
  }

  const left = await getSection(leftId);
  const right = await getSection(rightId);
  if (!left || !right) return null;
  return { leftSection: left, rightSection: right };
}

export async function updateSectionEnrichment(sectionId: string, data: Partial<LawSection>) {
  let firestoreSuccess = false;
  if (!isLocalDbActive()) {
    try {
      await adminDb.collection("sections").doc(sectionId).update({
        ...data,
        isEnriched: data.isEnriched !== undefined ? data.isEnriched : true,
        enrichedAt: new Date().toISOString()
      });
      firestoreSuccess = true;
    } catch (firestoreErr) {
      console.warn(`Firestore update failed for section ${sectionId}. Writing to local JSON database:`, firestoreErr);
    }
  }

  if (isLocalDbActive() || !firestoreSuccess) {
    const enrichments = loadLocalEnrichments();
    enrichments[sectionId] = {
      ...(enrichments[sectionId] || {}),
      ...data,
      isEnriched: data.isEnriched !== undefined ? data.isEnriched : true,
      enrichedAt: new Date().toISOString()
    };
    saveLocalEnrichments();
  }
}

export async function resetEnrichments() {
  if (isLocalDbActive()) {
    cachedEnrichments = {};
    fs.writeFileSync(ENRICHMENT_FILE, JSON.stringify({}, null, 2), "utf8");
    await updateSyncStatus({
      status: "idle",
      progress: 0,
      total: 0,
      message: "Sync has not been started yet."
    });
  } else {
    // Reset sections collection in Firestore
    const snapshot = await adminDb.collection("sections").get();
    const batch = adminDb.batch();
    snapshot.docs.forEach((doc: any) => {
      batch.update(doc.ref, {
        isEnriched: false,
        failureCount: 0,
        lastError: FieldValue.delete(),
        explanation: FieldValue.delete(),
        example: FieldValue.delete(),
        businessImpact: FieldValue.delete(),
        keyTakeaways: FieldValue.delete(),
        importantTerms: FieldValue.delete(),
        enrichedAt: FieldValue.delete()
      });
    });
    await batch.commit();
    await updateSyncStatus({
      status: "idle",
      progress: 0,
      total: 0,
      message: "Sync has not been started yet."
    });
  }
}

export async function enrichSectionOnDemand(secData: LawSection): Promise<LawSection> {
  const secId = secData.section_id;
  const text = secData.original_text || "";
  const title = secData.section_title || "Untitled Section";
  const number = secData.section_number || "";
  const actId = secData.act_id || "";
  const actTitle = secData.act_title || "";

  // Check for empty/repealed section
  const isRepealedOrEmpty = !text.trim() || 
    text.toLowerCase().includes("[repealed.]") || 
    text.toLowerCase().includes("[omitted.]") ||
    text.toLowerCase() === "repealed" ||
    text.toLowerCase() === "omitted";

  if (isRepealedOrEmpty) {
    const fallbackEnrichment = {
      explanation: "This section is empty, repealed, or omitted in the official statutory gazette.",
      example: "Not applicable.",
      businessImpact: "No direct business impact.",
      keyTakeaways: ["Section is repealed, omitted, or empty."],
      importantTerms: []
    };

    try {
      await updateSectionEnrichment(secId, {
        ...fallbackEnrichment,
        isEnriched: true
      });

      // Index in Qdrant
      await fetch("http://127.0.0.1:8000/index-section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section_id: secId,
          act_id: actId,
          section_number: number,
          section_title: title,
          act_title: actTitle,
          explanation: fallbackEnrichment.explanation,
          section_text: text
        })
      });
    } catch (err: any) {
      console.error(`Error processing fallback for ${secId}:`, err.message);
    }
    return {
      ...secData,
      ...fallbackEnrichment,
      isEnriched: true
    };
  }

  // Normal Section: Call FastAPI to enrich
  try {
    console.log(`Enriching section ${secId} on demand...`);
    const enrichResponse = await fetch("http://127.0.0.1:8000/enrich-section", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section_title: title,
        section_text: text
      })
    });

    if (!enrichResponse.ok) {
      throw new Error(`FastAPI enrichment failed: ${enrichResponse.statusText}`);
    }

    const enrichResult = await enrichResponse.json();
    if (!enrichResult.success || !enrichResult.data) {
      throw new Error(`FastAPI returned unsuccessful: ${JSON.stringify(enrichResult)}`);
    }

    const data = enrichResult.data;
    const enrichment = {
      explanation: data.explanation || "",
      example: data.example || "",
      businessImpact: data.businessImpact || "",
      keyTakeaways: Array.isArray(data.keyTakeaways) ? data.keyTakeaways : [],
      importantTerms: Array.isArray(data.importantTerms) ? data.importantTerms : [],
      isEnriched: true
    };

    // Save data to DB immediately
    await updateSectionEnrichment(secId, enrichment);

    // Call FastAPI to index in Qdrant
    await fetch("http://127.0.0.1:8000/index-section", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section_id: secId,
        act_id: actId,
        section_number: number,
        section_title: title,
        act_title: actTitle,
        explanation: enrichment.explanation,
        section_text: text
      })
    });

    return {
      ...secData,
      ...enrichment
    };
  } catch (err: any) {
    console.error(`Error enriching section ${secId} on demand:`, err.message);
    
    // Track failure attempts
    const currentFailures = (secData.failureCount || 0) + 1;
    const errorEnrichment = {
      explanation: "Failed to generate AI explanation after multiple attempts.",
      example: "Not available.",
      businessImpact: "Not available.",
      keyTakeaways: ["Enrichment failed for this section."],
      importantTerms: [],
      isEnriched: true,
      failureCount: currentFailures,
      lastError: err.message
    };

    if (currentFailures >= 3) {
      await updateSectionEnrichment(secId, errorEnrichment);
      return {
        ...secData,
        ...errorEnrichment
      };
    } else {
      await updateSectionEnrichment(secId, {
        isEnriched: false,
        failureCount: currentFailures,
        lastError: err.message
      });
      return {
        ...secData,
        isEnriched: false,
        failureCount: currentFailures,
        lastError: err.message
      };
    }
  }
}

export async function getUnenrichedSections(limit: number): Promise<LawSection[]> {
  if (isLocalDbActive()) {
    const allSecs = loadLocalSections();
    const enrichments = loadLocalEnrichments();
    const unenriched: LawSection[] = [];
    
    for (const sec of allSecs) {
      const enriched = enrichments[sec.section_id] || {};
      if (!enriched.isEnriched) {
        // Exclude failed sections if they failed more than 3 times
        if ((enriched.failureCount || 0) < 3) {
          unenriched.push({
            ...sec,
            isEnriched: false,
            ...enriched
          });
          if (unenriched.length >= limit) break;
        }
      }
    }
    return unenriched;
  } else {
    // We only retrieve sections that have isEnriched === false
    const snapshot = await adminDb.collection("sections")
      .where("isEnriched", "==", false)
      .limit(limit)
      .get();
    return snapshot.docs.map((doc: any) => doc.data() as LawSection);
  }
}

export async function getEnrichmentStats(): Promise<{ totalCount: number; enrichedCount: number; remainingCount: number }> {
  if (isLocalDbActive()) {
    const allSecs = loadLocalSections();
    const enrichments = loadLocalEnrichments();
    const totalCount = allSecs.length;
    
    let enrichedCount = 0;
    Object.keys(enrichments).forEach(key => {
      if (enrichments[key].isEnriched) {
        enrichedCount++;
      }
    });

    return {
      totalCount,
      enrichedCount,
      remainingCount: Math.max(0, totalCount - enrichedCount)
    };
  } else {
    const totalSnap = await adminDb.collection("sections").count().get();
    const enrichedSnap = await adminDb.collection("sections").where("isEnriched", "==", true).count().get();
    const totalCount = totalSnap.data().count;
    const enrichedCount = enrichedSnap.data().count;
    return {
      totalCount,
      enrichedCount,
      remainingCount: Math.max(0, totalCount - enrichedCount)
    };
  }
}

// -------------------------------------------------------------
// Database Functions (Sync Status)
// -------------------------------------------------------------

export async function getSyncStatus(): Promise<SyncProgress> {
  if (!isLocalDbActive()) {
    try {
      const doc = await adminDb.collection("metadata").doc("laws_sync").get();
      if (doc.exists) {
        return doc.data() as SyncProgress;
      }
    } catch (firestoreErr) {
      console.warn("Firestore sync status retrieval failed. Falling back to local JSON database:", firestoreErr);
    }
  }

  if (fs.existsSync(SYNC_STATUS_FILE)) {
    try {
      const content = fs.readFileSync(SYNC_STATUS_FILE, "utf8");
      return JSON.parse(content);
    } catch (e) {
      // ignore
    }
  }
  // Check if we already have the local files loaded (in which case syncing is implicitly completed)
  const actsExist = fs.existsSync(path.join(process.cwd(), "data", "all_acts.json"));
  if (actsExist) {
    return {
      status: "completed",
      progress: 1,
      total: 1,
      message: "Offline Local Database Mode: Reading from JSON files is active."
    };
  }
  return { status: "idle", progress: 0, total: 0, message: "Sync has not been started yet." };
}

export async function updateSyncStatus(status: Partial<SyncProgress>) {
  let firestoreSuccess = false;
  if (!isLocalDbActive()) {
    try {
      await adminDb.collection("metadata").doc("laws_sync").set(
        {
          ...status,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
      firestoreSuccess = true;
    } catch (firestoreErr) {
      console.warn("Firestore update sync status failed. Writing to local JSON database:", firestoreErr);
    }
  }

  if (isLocalDbActive() || !firestoreSuccess) {
    const current = await getSyncStatus();
    const updated = {
      ...current,
      ...status,
      updatedAt: new Date().toISOString()
    };
    fs.writeFileSync(SYNC_STATUS_FILE, JSON.stringify(updated, null, 2), "utf8");
  }
}
