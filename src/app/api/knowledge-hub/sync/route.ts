import { NextRequest, NextResponse } from "next/server";
import { getSyncStatus, updateSyncStatus, isLocalDbActive } from "@/lib/db";
import { seedActs, seedSections } from "@/lib/sync-laws";

export async function GET(req: NextRequest) {
  try {
    const status = await getSyncStatus();
    return NextResponse.json({ success: true, status });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    if (action === "seed_acts") {
      if (isLocalDbActive()) {
        await updateSyncStatus({ status: "completed", message: "Offline Local Database Mode: Acts loaded directly from all_acts.json." });
        return NextResponse.json({ success: true, message: "Started seeding acts in background." });
      }

      // Run in background and return immediately
      seedActs()
        .then(async (count) => {
          await updateSyncStatus({ status: "completed", message: `Successfully seeded ${count} acts.` });
        })
        .catch(async (err) => {
          await updateSyncStatus({ status: "failed", message: `Seeding acts failed: ${err.message}`, error: err.message });
        });

      return NextResponse.json({ success: true, message: "Started seeding acts in background." });
    }

    if (action === "seed_sections") {
      if (isLocalDbActive()) {
        await updateSyncStatus({ status: "completed", message: "Offline Local Database Mode: Sections loaded directly from all_sections.json." });
        return NextResponse.json({ success: true, message: "Started seeding sections in background." });
      }

      // Run in background and return immediately
      seedSections()
        .then(async (count) => {
          await updateSyncStatus({ status: "completed", message: `Successfully seeded ${count} sections.` });
        })
        .catch(async (err) => {
          await updateSyncStatus({ status: "failed", message: `Seeding sections failed: ${err.message}`, error: err.message });
        });

      return NextResponse.json({ success: true, message: "Started seeding sections in background." });
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
