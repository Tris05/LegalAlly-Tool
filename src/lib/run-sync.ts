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

// 1. Manually load environment variables from .env.local
function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    console.log("No .env.local file found. Relying on system environment variables.");
    return;
  }
  
  const content = fs.readFileSync(envPath, "utf8");
  content.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    
    const index = trimmed.indexOf("=");
    if (index === -1) return;
    
    const key = trimmed.substring(0, index).trim();
    let val = trimmed.substring(index + 1).trim();
    
    // Remove outer quotes and unescape newlines in private key
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.substring(1, val.length - 1);
    }
    val = val.replace(/\\n/g, "\n");
    
    process.env[key] = val;
  });
  console.log("Environment variables loaded from .env.local successfully.");
}

loadEnv();

const { adminDb } = require("./firebase-admin");
const { isLocalDbActive, updateSyncStatus, getUnenrichedSections, updateSectionEnrichment } = require("./db");

async function main() {
  const action = process.argv[2] || "all"; // "seed_acts", "seed_sections", "enrich", or "all"

  try {
    const isLocal = isLocalDbActive();

    // Action: seed_acts
    if (action === "seed_acts" || action === "all") {
      console.log("\n--- SEEDING ACTS ---");
      if (isLocal) {
        console.log("Local DB Mode is active. Acts are loaded directly from data/all_acts.json. Seeding skipped.");
        await updateSyncStatus({ status: "completed", message: "Offline Local Database Mode: Acts loaded directly from data/all_acts.json." });
      } else {
        const actsFile = path.join(process.cwd(), "data", "all_acts.json");
        if (!fs.existsSync(actsFile)) {
          throw new Error(`Acts file not found at ${actsFile}`);
        }
        
        const acts = JSON.parse(fs.readFileSync(actsFile, "utf8")) as any[];
        console.log(`Loaded ${acts.length} acts from JSON. Committing to Firestore...`);
        
        const actChunks = chunkArray(acts, 500);
        let actCount = 0;
        for (const chunk of actChunks) {
          const batch = adminDb.batch();
          for (const act of chunk) {
            const actId = act._id || act.act_id;
            const docRef = adminDb.collection("acts").doc(actId);
            batch.set(docRef, {
              act_id: actId,
              title: act.title || "Untitled Act",
              act_id_original: act.act_id_original || "",
              enactment_date: act.enactment_date || "",
              description: typeof act.description === "string" ? act.description : JSON.stringify(act.description) || ""
            }, { merge: true });
          }
          await batch.commit();
          actCount += chunk.length;
          console.log(`Seeded ${actCount} / ${acts.length} acts...`);
        }
        console.log("Acts seeding completed successfully.");
      }
    }

    // Action: seed_sections
    if (action === "seed_sections" || action === "all") {
      console.log("\n--- SEEDING SECTIONS ---");
      if (isLocal) {
        console.log("Local DB Mode is active. Sections are loaded directly from data/all_sections.json. Seeding skipped.");
        await updateSyncStatus({ status: "completed", message: "Offline Local Database Mode: Sections loaded directly from data/all_sections.json." });
      } else {
        const sectionsFile = path.join(process.cwd(), "data", "all_sections.json");
        if (!fs.existsSync(sectionsFile)) {
          throw new Error(`Sections file not found at ${sectionsFile}`);
        }
        
        const sections = JSON.parse(fs.readFileSync(sectionsFile, "utf8")) as any[];
        console.log(`Loaded ${sections.length} sections from JSON. Committing to Firestore...`);
        
        const sectionChunks = chunkArray(sections, 500);
        let secCount = 0;
        for (const chunk of sectionChunks) {
          const batch = adminDb.batch();
          for (const sec of chunk) {
            const secId = sec._id || sec.section_id;
            const docRef = adminDb.collection("sections").doc(secId);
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
          secCount += chunk.length;
          console.log(`Seeded ${secCount} / ${sections.length} sections...`);
        }
        console.log("Sections seeding completed successfully.");
      }
    }

    // Action: enrich (consolidated enrichment + Qdrant indexing)
    if (action === "enrich" || action === "all") {
      console.log("\n--- ENRICHING SECTIONS ---");
      
      // We will loop and process in pages of 10 to avoid loading all into memory
      let hasMore = true;
      let processed = 0;

      while (hasMore) {
        // Query next batch of unenriched sections
        const unenrichedSections = await getUnenrichedSections(10);

        if (unenrichedSections.length === 0) {
          console.log("All sections are enriched!");
          hasMore = false;
          break;
        }

        for (const secData of unenrichedSections) {
          const secId = secData.section_id;
          const text = secData.original_text || "";
          const title = secData.section_title || "Untitled Section";
          const number = secData.section_number || "";
          const actId = secData.act_id || "";
          const actTitle = secData.act_title || "";

          // Check if repealed or empty
          const isRepealedOrEmpty = !text.trim() || 
            text.toLowerCase().includes("[repealed.]") || 
            text.toLowerCase().includes("[omitted.]") ||
            text.toLowerCase() === "repealed" ||
            text.toLowerCase() === "omitted";

          if (isRepealedOrEmpty) {
            const fallback = {
              explanation: "This section is empty, repealed, or omitted in the official statutory gazette.",
              example: "Not applicable.",
              businessImpact: "No direct business impact.",
              keyTakeaways: ["Section is empty, repealed, or omitted."],
              importantTerms: []
            };

            try {
              await updateSectionEnrichment(secId, {
                ...fallback,
                isEnriched: true
              });

              // Index basic title in Qdrant
              await fetch("http://127.0.0.1:8000/index-section", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  section_id: secId,
                  act_id: actId,
                  section_number: number,
                  section_title: title,
                  act_title: actTitle,
                  explanation: fallback.explanation,
                  section_text: text
                })
              });
              processed++;
              console.log(`[SKIPPED REPEALED] Section ${number} (${actTitle})`);
            } catch (err: any) {
              console.error(`Error indexing fallback for ${secId}:`, err.message);
            }
            continue;
          }

          // Fetch enrichment from FastAPI
          try {
            console.log(`Enriching Section ${number} (${actTitle})...`);
            const response = await fetch("http://127.0.0.1:8000/enrich-section", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                section_title: title,
                section_text: text
              })
            });

            if (!response.ok) {
              throw new Error(`FastAPI enrichment HTTP error: ${response.statusText}`);
            }

            const result = await response.json();
            if (!result.success || !result.data) {
              throw new Error(`FastAPI returned failure: ${JSON.stringify(result)}`);
            }

            const data = result.data;
            const explanation = data.explanation || "";
            const example = data.example || "";
            const businessImpact = data.businessImpact || "";
            const keyTakeaways = Array.isArray(data.keyTakeaways) ? data.keyTakeaways : [];
            const importantTerms = Array.isArray(data.importantTerms) ? data.importantTerms : [];

            // 1. Update DB immediately as returned
            await updateSectionEnrichment(secId, {
              explanation,
              example,
              businessImpact,
              keyTakeaways,
              importantTerms,
              isEnriched: true
            });

            // 2. Index in Qdrant
            await fetch("http://127.0.0.1:8000/index-section", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                section_id: secId,
                act_id: actId,
                section_number: number,
                section_title: title,
                act_title: actTitle,
                explanation,
                section_text: text
              })
            });

            processed++;
            console.log(`[ENRICHED] Section ${number} (${actTitle}) successfully.`);
          } catch (err: any) {
            console.error(`[FAILED] Section ${number} (${actTitle}):`, err.message);
            
            const currentFailures = (secData.failureCount || 0) + 1;
            if (currentFailures >= 3) {
              // If failed multiple times, mark as enriched with error status so it doesn't block forever
              await updateSectionEnrichment(secId, {
                explanation: "Failed to generate AI enrichment after multiple attempts.",
                example: "Not available.",
                businessImpact: "Not available.",
                keyTakeaways: ["Enrichment failed for this section."],
                importantTerms: [],
                isEnriched: true,
                failureCount: currentFailures,
                lastError: err.message
              });
            } else {
              await updateSectionEnrichment(secId, {
                isEnriched: false,
                failureCount: currentFailures,
                lastError: err.message
              });
            }
          }
        }
        
        console.log(`Batch processed. Total processed in this session: ${processed}`);
        // Quick rest to avoid CPU hammer
        await new Promise(r => setTimeout(r, 500));
      }
    }

    console.log("\nAll requested tasks completed successfully!");
    process.exit(0);
  } catch (err: any) {
    console.error("Execution aborted due to critical error:", err.message);
    process.exit(1);
  }
}

main();
