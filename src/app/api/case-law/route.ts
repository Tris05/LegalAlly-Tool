import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    // Check backend health
    const backendHealthUrl = "http://127.0.0.1:8000/health";
    let backendOnline = false;
    try {
      const healthCheck = await fetch(backendHealthUrl, { signal: AbortSignal.timeout(2000) });
      if (healthCheck.ok) {
        backendOnline = true;
      }
    } catch (e) {
      backendOnline = false;
    }

    if (!backendOnline) {
      return NextResponse.json({
        success: false,
        error: "FastAPI Backend is Offline. Please run the backend server using 'backend\\run_backend.bat' in your workspace folder."
      }, { status: 503 });
    }

    // 1. Search action
    if (action === "search") {
      const { query, page = 1, page_size = 10, search_mode = "keyword" } = body;
      const res = await fetch("http://127.0.0.1:8000/search-judgments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, page, page_size, search_mode }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Search request failed on backend");
      }
      const data = await res.json();
      return NextResponse.json(data);
    } 
    
    // 2. Enrich action
    if (action === "enrich") {
      const { id } = body;
      if (!id) {
        return NextResponse.json({ success: false, error: "Missing judgment ID" }, { status: 400 });
      }
      const res = await fetch(`http://127.0.0.1:8000/judgments/${id}/enrich`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Enrichment request failed on backend");
      }
      const data = await res.json();
      return NextResponse.json(data);
    }

    // 3. Get detailed judgment action
    if (action === "get") {
      const { id } = body;
      if (!id) {
        return NextResponse.json({ success: false, error: "Missing judgment ID" }, { status: 400 });
      }
      const res = await fetch(`http://127.0.0.1:8000/judgments/${id}`);
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Get details request failed on backend");
      }
      const data = await res.json();
      return NextResponse.json(data);
    }

    // 4. Sync Status action
    if (action === "sync_status") {
      const res = await fetch("http://127.0.0.1:8000/judgments/sync/status");
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to fetch sync status");
      }
      const data = await res.json();
      return NextResponse.json(data);
    }

    // 5. Sync Start action
    if (action === "sync_start") {
      const res = await fetch("http://127.0.0.1:8000/judgments/sync/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to start sync pipeline");
      }
      const data = await res.json();
      return NextResponse.json(data);
    }

    // 6. Sync Stop action
    if (action === "sync_stop") {
      const res = await fetch("http://127.0.0.1:8000/judgments/sync/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to stop sync pipeline");
      }
      const data = await res.json();
      return NextResponse.json(data);
    }

    // 7. Rebuild Index action
    if (action === "rebuild_index") {
      const res = await fetch("http://127.0.0.1:8000/judgments/sync/rebuild-index", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to trigger index rebuild");
      }
      const data = await res.json();
      return NextResponse.json(data);
    }

    // 4. Default legacy action (query search and return first case details)
    const { query } = body;
    if (!query) {
      return NextResponse.json({ success: false, error: "No query or action provided" }, { status: 400 });
    }
    
    const res = await fetch("http://127.0.0.1:8000/search-judgments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, page: 1, page_size: 1 }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || "Search request failed on backend");
    }
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      const firstId = data.results[0].id;
      const detailRes = await fetch(`http://127.0.0.1:8000/judgments/${firstId}`);
      if (!detailRes.ok) {
        throw new Error("Failed to retrieve matching case details");
      }
      const detailData = await detailRes.json();
      // Format as expected by legacy client
      return NextResponse.json({ success: true, data: detailData.judgment });
    } else {
      return NextResponse.json({ success: false, error: "No matching case found" });
    }

  } catch (error: any) {
    console.error("API Case Law proxy error:", error);
    return NextResponse.json({ success: false, error: error.message || "Failed to communicate with API" }, { status: 500 });
  }
}
