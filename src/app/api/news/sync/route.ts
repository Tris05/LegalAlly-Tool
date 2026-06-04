import { NextRequest, NextResponse } from "next/server";
import { syncNewsWithRss } from "@/lib/sync";

export async function GET(req: NextRequest) {
  try {
    const result = await syncNewsWithRss();
    if (result.success) {
      return NextResponse.json({ success: true, count: result.count });
    } else {
      return NextResponse.json({ error: result.error || "Sync failed" }, { status: 500 });
    }
  } catch (error: any) {
    console.error("API news sync error:", error);
    return NextResponse.json({ error: error.message || "Failed to trigger sync" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
