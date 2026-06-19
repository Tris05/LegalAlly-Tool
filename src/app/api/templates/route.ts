import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { seedTemplates, isTemplatesSeeded } from "@/lib/templates";
import { LEGAL_TEMPLATES } from "@/lib/templates-data";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forceSeed = searchParams.get("seed") === "true";
    
    let templates: any[] = [];
    const useLocalDb = process.env.USE_LOCAL_DB === "true";
    
    if (useLocalDb) {
      templates = LEGAL_TEMPLATES;
    } else {
      try {
        // Check seed status
        const seeded = await isTemplatesSeeded();
        if (!seeded || forceSeed) {
          console.log("Draft templates not seeded or force-seed requested. Seeding...");
          await seedTemplates();
        }
        
        // Fetch all templates from Firestore
        const snapshot = await adminDb.collection("draft_templates").get();
        snapshot.forEach((doc: any) => {
          templates.push({ id: doc.id, ...doc.data() });
        });
      } catch (dbError: any) {
        console.warn("Firestore access failed. Falling back to local templates database:", dbError.message);
        templates = LEGAL_TEMPLATES;
      }
    }
    
    if (templates.length === 0) {
      templates = LEGAL_TEMPLATES;
    }
    
    return NextResponse.json({ success: true, templates });
  } catch (error: any) {
    console.error("API Templates error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch templates" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    console.log("Manual trigger for draft templates seeding...");
    const result = await seedTemplates();
    if (result.success) {
      return NextResponse.json({ success: true, count: result.count });
    } else {
      return NextResponse.json({ 
        success: true, 
        count: LEGAL_TEMPLATES.length, 
        warning: "Seeding failed on Firestore (quota limits), using local template library."
      });
    }
  } catch (error: any) {
    console.error("API Templates seeding error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed templates" }, { status: 500 });
  }
}
