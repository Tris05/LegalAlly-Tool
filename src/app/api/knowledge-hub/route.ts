import { NextRequest, NextResponse } from "next/server";
import { getActs, getSections, getSection, getSectionsCompare, enrichSectionOnDemand } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    // Action 1: Browse all Acts
    if (action === "browse_acts") {
      const acts = await getActs();
      return NextResponse.json({ success: true, acts });
    }

    // Action 2: Browse all sections for a specific Act
    if (action === "browse_sections") {
      const actId = searchParams.get("act_id");
      if (!actId) {
        return NextResponse.json({ error: "Missing act_id parameter" }, { status: 400 });
      }

      const sections = await getSections(actId);
      return NextResponse.json({ success: true, sections });
    }

    // Action 3: Fetch details for a specific section (including related sections)
    if (action === "section_details") {
      const sectionId = searchParams.get("section_id");
      if (!sectionId) {
        return NextResponse.json({ error: "Missing section_id parameter" }, { status: 400 });
      }

      let sectionData = await getSection(sectionId);
      if (!sectionData) {
        return NextResponse.json({ error: "Section not found" }, { status: 404 });
      }

      // Enrich on demand if not enriched!
      if (!sectionData.isEnriched) {
        sectionData = await enrichSectionOnDemand(sectionData);
      }

      // Fetch related sections from Qdrant
      let relatedSections: any[] = [];
      try {
        const searchResponse = await fetch("http://127.0.0.1:8000/search-related", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            section_id: sectionId,
            section_number: sectionData?.section_number || "0",
            section_title: sectionData?.section_title || "",
            act_title: sectionData?.act_title || "",
            explanation: sectionData?.explanation || "",
            section_text: sectionData?.original_text || "",
            limit: 3
          }),
          signal: AbortSignal.timeout(60000)
        });

        if (searchResponse.ok) {
          const searchResult = await searchResponse.json();
          if (searchResult.success && searchResult.results) {
            relatedSections = searchResult.results;
          }
        }
      } catch (qdrantErr: any) {
        console.error("Qdrant related sections search failed:", qdrantErr.message);
      }

      return NextResponse.json({
        success: true,
        section: sectionData,
        relatedSections
      });
    }

    // Action 4: Compare two sections side-by-side
    if (action === "compare") {
      const leftId = searchParams.get("leftId");
      const rightId = searchParams.get("rightId");

      if (!leftId || !rightId) {
        return NextResponse.json({ error: "Missing leftId or rightId for comparison" }, { status: 400 });
      }

      let compareData = await getSectionsCompare(leftId, rightId);
      if (!compareData) {
        return NextResponse.json({ error: "One or both sections could not be found" }, { status: 404 });
      }

      // Enrich on demand if not enriched!
      if (!compareData.leftSection.isEnriched) {
        compareData.leftSection = await enrichSectionOnDemand(compareData.leftSection);
      }
      if (!compareData.rightSection.isEnriched) {
        compareData.rightSection = await enrichSectionOnDemand(compareData.rightSection);
      }

      return NextResponse.json({
        success: true,
        leftSection: compareData.leftSection,
        rightSection: compareData.rightSection
      });
    }

    return NextResponse.json({ error: "Invalid action parameter" }, { status: 400 });
  } catch (error: any) {
    console.error("API GET Knowledge Hub error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch details" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query || !query.trim()) {
      return NextResponse.json({ error: "Empty search query provided" }, { status: 400 });
    }

    console.log(`Performing semantic search for: "${query}"`);

    // Call Python FastAPI to search Qdrant
    const searchResponse = await fetch("http://127.0.0.1:8000/search-semantic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: query,
        limit: 10
      }),
      signal: AbortSignal.timeout(60000)
    });

    if (!searchResponse.ok) {
      throw new Error(`FastAPI search returned status ${searchResponse.status}`);
    }

    const searchResult = await searchResponse.json();
    if (!searchResult.success || !searchResult.results) {
      throw new Error("FastAPI search call returned success=false");
    }

    const vectorMatches = searchResult.results; // [{section_id, score, ...}]
    const enrichedResults = [];

    // Retrieve full documents from local database or Firestore for matches
    for (const match of vectorMatches) {
      const sectionData = await getSection(match.section_id);
      if (sectionData) {
        enrichedResults.push({
          ...sectionData,
          score: match.score
        });
      }
    }

    return NextResponse.json({
      success: true,
      results: enrichedResults
    });

  } catch (error: any) {
    console.error("API POST Knowledge Hub search error:", error);
    return NextResponse.json({ error: error.message || "Failed to search knowledge hub" }, { status: 500 });
  }
}
