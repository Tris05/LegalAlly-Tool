import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { seedProcedures, isProceduresSeeded } from "@/lib/procedures";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forceSeed = searchParams.get("seed") === "true";
    
    // Check seed status
    const seeded = await isProceduresSeeded();
    if (!seeded || forceSeed) {
      console.log("Procedures not seeded or force-seed requested. Seeding...");
      await seedProcedures();
    }
    
    // Fetch all procedures from Firestore
    const snapshot = await adminDb.collection("procedures").get();
    const procedures: any[] = [];
    snapshot.forEach((doc) => {
      procedures.push({ id: doc.id, ...doc.data() });
    });
    
    return NextResponse.json({ success: true, procedures });
  } catch (error: any) {
    console.error("API Procedures error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch procedures" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    console.log("Manual trigger for procedures seeding...");
    const result = await seedProcedures();
    if (result.success) {
      return NextResponse.json({ success: true, count: result.count });
    } else {
      return NextResponse.json({ error: result.error || "Seeding failed" }, { status: 500 });
    }
  } catch (error: any) {
    console.error("API Procedures seeding error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed procedures" }, { status: 500 });
  }
}
