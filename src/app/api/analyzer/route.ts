import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ success: false, error: "No document file provided" }, { status: 400 });
    }

    // 1. Check if the local FastAPI backend is running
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

    // 2. Forward the file to the FastAPI backend
    const backendAnalyzeUrl = "http://127.0.0.1:8000/analyze";
    
    // Read file into Buffer/Blob and construct new FormData for backend
    const fileBuffer = await file.arrayBuffer();
    const fileBlob = new Blob([fileBuffer], { type: file.type });
    
    const backendFormData = new FormData();
    backendFormData.append("file", fileBlob, file.name);

    console.log(`Forwarding '${file.name}' to FastAPI backend for analysis (streaming)...`);
    const backendResponse = await fetch(backendAnalyzeUrl, {
      method: "POST",
      body: backendFormData
    });

    if (!backendResponse.ok) {
      const errorText = await backendResponse.text();
      let errorMessage = "FastAPI backend analysis failed";
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.detail || errorMessage;
      } catch (e) {}
      
      return NextResponse.json({
        success: false,
        error: errorMessage
      }, { status: backendResponse.status });
    }

    // Proxy the readable stream directly to the frontend client
    return new NextResponse(backendResponse.body, {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      }
    });

  } catch (error: any) {
    console.log("API Analyzer error (handled):", error?.message || error);
    return NextResponse.json({ success: false, error: error.message || "Failed to analyze document" }, { status: 500 });
  }
}

