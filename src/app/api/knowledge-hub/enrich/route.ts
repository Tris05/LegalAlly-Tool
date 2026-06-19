import { NextRequest, NextResponse } from "next/server";
import { getUnenrichedSections, getEnrichmentStats, getSection, resetEnrichments, enrichSectionOnDemand } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const stats = await getEnrichmentStats();
    return NextResponse.json({
      success: true,
      ...stats
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await resetEnrichments();
    return NextResponse.json({
      success: true,
      message: "AI enrichment database cleared and pipeline reset successfully."
    });
  } catch (error: any) {
    console.error("API DELETE Knowledge Hub reset error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sectionId = searchParams.get("section_id");

    let sectionsToEnrich: any[] = [];
    if (sectionId) {
      const section = await getSection(sectionId);
      if (section) {
        sectionsToEnrich = [section];
      }
    } else {
      const limitParam = searchParams.get("batch_size") || "10";
      const batchSize = Math.min(parseInt(limitParam, 10) || 10, 50);
      sectionsToEnrich = await getUnenrichedSections(batchSize);
    }

    if (sectionsToEnrich.length === 0) {
      return NextResponse.json({
        success: true,
        enrichedCount: 0,
        message: "No sections found to enrich!"
      });
    }

    let successCount = 0;
    const processedResults = [];

    for (const secData of sectionsToEnrich) {
      try {
        const enriched = await enrichSectionOnDemand(secData);
        if (enriched.isEnriched && (!enriched.lastError || enriched.explanation !== "Failed to generate AI explanation after multiple attempts.")) {
          successCount++;
          processedResults.push({ id: secData.section_id, status: (enriched.explanation || "").includes("repealed") || (enriched.explanation || "").includes("omitted") ? "fallback" : "enriched" });
        } else {
          processedResults.push({ id: secData.section_id, status: "error", error: enriched.lastError || "Enrichment failed." });
        }
      } catch (err: any) {
        processedResults.push({ id: secData.section_id, status: "error", error: err.message });
      }
    }

    return NextResponse.json({
      success: true,
      enrichedCount: successCount,
      processed: processedResults
    });
  } catch (error: any) {
    console.error("Batch enrichment route error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
