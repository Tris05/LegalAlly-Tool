import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { syncNewsWithRss } from "@/lib/sync";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || "all";
    const timeRange = searchParams.get("timeRange") || "all";

    // 1. Lazy Sync check: check if we need to pull fresh articles
    let syncNeeded = false;
    let isDbEmpty = false;
    
    try {
      const syncMetaRef = adminDb.collection("metadata").doc("news_sync");
      const doc = await syncMetaRef.get();
      
      if (!doc.exists) {
        syncNeeded = true;
        isDbEmpty = true;
      } else {
        const data = doc.data();
        const lastSyncedAt = data?.lastSyncedAt;
        if (!lastSyncedAt) {
          syncNeeded = true;
          isDbEmpty = true;
        } else {
          const timeSinceSync = Date.now() - new Date(lastSyncedAt).getTime();
          // Sync if last sync was more than 6 hours ago (6 * 3600 * 1000 = 21,600,000 ms)
          if (timeSinceSync > 6 * 3600 * 1000) {
            syncNeeded = true;
          }
        }
      }
    } catch (metaErr) {
      console.error("Error reading sync metadata:", metaErr);
      // Fallback: check if the news collection itself is empty
      const sampleSnap = await adminDb.collection("legal_news").limit(1).get();
      if (sampleSnap.empty) {
        syncNeeded = true;
        isDbEmpty = true;
      }
    }

    if (syncNeeded) {
      if (isDbEmpty) {
        console.log("Database is empty. Triggering synchronous news sync...");
        await syncNewsWithRss();
      } else {
        console.log("Database news is stale. Triggering background news sync...");
        // Run in the background without awaiting to keep client response times low
        syncNewsWithRss().catch((err) => console.error("Background sync error:", err));
      }
    }

    // 2. Query Firestore (Fetch latest 500 articles)
    // Ordered by publishedAt descending, limited to 500 to keep it highly performant
    const newsSnap = await adminDb.collection("legal_news")
      .orderBy("publishedAt", "desc")
      .limit(500)
      .get();

    const allArticles: any[] = [];
    newsSnap.forEach((doc) => {
      allArticles.push({ id: doc.id, ...doc.data() });
    });

    // 3. Filter in memory
    let filteredNews = allArticles;

    if (category !== "all") {
      filteredNews = filteredNews.filter((n) => n.category === category);
    }

    if (timeRange !== "all") {
      const now = Date.now();
      let limitMs = 0;
      if (timeRange === "24h") limitMs = 24 * 3600000;
      else if (timeRange === "week") limitMs = 7 * 24 * 3600000;
      else if (timeRange === "month") limitMs = 30 * 24 * 3600000;

      if (limitMs > 0) {
        filteredNews = filteredNews.filter(
          (n) => now - new Date(n.publishedAt).getTime() <= limitMs
        );
      }
    }

    // 4. Return top 20 articles for the selected time range/category
    const slicedNews = filteredNews.slice(0, 20);

    return NextResponse.json({ success: true, news: slicedNews });
  } catch (error: any) {
    console.error("API News error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch legal news" }, { status: 500 });
  }
}
