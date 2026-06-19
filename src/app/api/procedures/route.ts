import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { seedProcedures, isProceduresSeeded } from "@/lib/procedures";
import { PROCEDURES_SEED_DATA } from "@/lib/procedures-data";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forceSeed = searchParams.get("seed") === "true";
    
    let procedures: any[] = [];
    const useLocalDb = process.env.USE_LOCAL_DB === "true";
    
    if (useLocalDb) {
      procedures = PROCEDURES_SEED_DATA;
    } else {
      try {
        // Check seed status
        const seeded = await isProceduresSeeded();
        if (!seeded || forceSeed) {
          console.log("Procedures not seeded or force-seed requested. Seeding...");
          await seedProcedures();
        }
        
        // Fetch all procedures from Firestore
        const snapshot = await adminDb.collection("procedures").get();
        snapshot.forEach((doc: any) => {
          procedures.push({ id: doc.id, ...doc.data() });
        });
      } catch (dbError: any) {
        console.warn("Firestore access failed. Falling back to local procedures database:", dbError.message);
        procedures = PROCEDURES_SEED_DATA;
      }
    }
    
    if (procedures.length === 0) {
      procedures = PROCEDURES_SEED_DATA;
    }
    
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
      return NextResponse.json({ 
        success: true, 
        count: PROCEDURES_SEED_DATA.length, 
        warning: "Seeding failed on Firestore (quota limits), using local procedure library." 
      });
    }
  } catch (error: any) {
    console.error("API Procedures seeding error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed procedures" }, { status: 500 });
  }
}
