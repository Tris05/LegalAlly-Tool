import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { seedTemplates, isTemplatesSeeded } from "@/lib/templates";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forceSeed = searchParams.get("seed") === "true";
    
    // Check seed status
    const seeded = await isTemplatesSeeded();
    if (!seeded || forceSeed) {
      console.log("Draft templates not seeded or force-seed requested. Seeding...");
      await seedTemplates();
    }
    
    // Fetch all templates from Firestore
    const snapshot = await adminDb.collection("draft_templates").get();
    const templates: any[] = [];
    snapshot.forEach((doc) => {
      templates.push({ id: doc.id, ...doc.data() });
    });
    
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
      return NextResponse.json({ error: result.error || "Seeding failed" }, { status: 500 });
    }
  } catch (error: any) {
    console.error("API Templates seeding error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed templates" }, { status: 500 });
  }
}
