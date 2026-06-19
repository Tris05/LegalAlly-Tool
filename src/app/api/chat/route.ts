import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history } = body;

    if (!message) {
      return NextResponse.json({ error: "Empty message provided" }, { status: 400 });
    }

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

    // Proxy request to python backend
    const res = await fetch("http://127.0.0.1:8000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || "Chat request failed on backend");
    }

    const data = await res.json();
    return NextResponse.json(data);

  } catch (error: any) {
    console.error("API Chat proxy error:", error);
    return NextResponse.json({ error: error.message || "Failed to communicate with chat server" }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Check backend health
    const backendHealthUrl = "http://127.0.0.1:8000/health";
    let backendOnline = false;
    try {
      const healthCheck = await fetch(backendHealthUrl, { signal: AbortSignal.timeout(1000) });
      if (healthCheck.ok) {
        backendOnline = true;
      }
    } catch (e) {
      backendOnline = false;
    }

    if (!backendOnline) {
      return NextResponse.json({ success: true, questions: [] });
    }

    const res = await fetch("http://127.0.0.1:8000/chat/cache/questions");
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || "Cache questions request failed on backend");
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("API Chat GET error:", error);
    return NextResponse.json({ success: false, error: error.message || "Failed to fetch cached questions" }, { status: 550 });
  }
}
