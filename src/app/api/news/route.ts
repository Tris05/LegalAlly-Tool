import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { syncNewsWithRss, CATEGORY_MAP, parseRssXml } from "@/lib/sync";

// ---------------------------------------------------------------------------
// Server-side in-memory news cache
// ---------------------------------------------------------------------------
// Keyed by category ("all" | specific category id).
// The "all" key stores every article; category-specific keys are derived from
// it so a filter change never triggers a new Firestore read.
// TTL: 30 minutes — balances freshness vs. quota cost.
// ---------------------------------------------------------------------------

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

interface CacheEntry {
  articles: any[];
  fetchedAt: number; // Date.now()
}

// Module-level — survives across requests in the same Next.js server process
const newsCache = new Map<string, CacheEntry>();

function isCacheValid(entry: CacheEntry | undefined): boolean {
  if (!entry) return false;
  return Date.now() - entry.fetchedAt < CACHE_TTL_MS;
}

function applyTimeFilter(articles: any[], timeRange: string): any[] {
  if (timeRange === "all") return articles;
  const now = Date.now();
  const limits: Record<string, number> = {
    "24h": 24 * 3600_000,
    "week": 7 * 24 * 3600_000,
    "month": 30 * 24 * 3600_000,
  };
  const limitMs = limits[timeRange] ?? 0;
  if (!limitMs) return articles;
  return articles.filter((n) => now - new Date(n.publishedAt).getTime() <= limitMs);
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category  = searchParams.get("category")  || "all";
    const timeRange = searchParams.get("timeRange") || "all";
    const force     = searchParams.get("force")     === "true";

    const useLocalDb = process.env.USE_LOCAL_DB === "true";

    // -----------------------------------------------------------------------
    // LOCAL-DB / RSS MODE — cache RSS results in the same map
    // -----------------------------------------------------------------------
    if (useLocalDb) {
      const cacheKey = `rss:${category}`;
      const cached   = newsCache.get(cacheKey);

      if (!force && isCacheValid(cached)) {
        const filtered = applyTimeFilter(cached!.articles, timeRange);
        return NextResponse.json({
          success: true,
          news: filtered.slice(0, 20),
          cached: true,
        });
      }

      // Cache miss or expired — fetch from RSS
      let articles: any[] = [];
      const categoriesToSync = category === "all" ? Object.keys(CATEGORY_MAP) : [category];

      for (const catId of categoriesToSync) {
        const { query } = CATEGORY_MAP[catId];
        const encodedQuery = encodeURIComponent(query);
        const rssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=en-IN&gl=IN&ceid=IN:en`;
        try {
          const response = await fetch(rssUrl);
          if (response.ok) {
            const xmlText = await response.text();
            articles.push(...parseRssXml(xmlText, catId).slice(0, 15));
          }
        } catch (err) {
          console.error(`RSS fetch error for ${catId}:`, err);
        }
      }

      // Sort newest-first and normalise id
      articles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      articles = articles.map((item) => ({ id: item.guid, ...item }));

      // Store in cache
      newsCache.set(cacheKey, { articles, fetchedAt: Date.now() });

      const filtered = applyTimeFilter(articles, timeRange);
      return NextResponse.json({ success: true, news: filtered.slice(0, 20), cached: false });
    }

    // -----------------------------------------------------------------------
    // FIRESTORE MODE
    // -----------------------------------------------------------------------

    // Try to resolve from the "all" cache first so category switching is free
    const allCacheEntry = newsCache.get("all");
    const cacheHit =
      !force &&
      isCacheValid(allCacheEntry) &&
      // For specific categories we can still use the "all" pool
      (category === "all" || isCacheValid(newsCache.get(category)));

    if (cacheHit) {
      // Serve from memory — zero Firestore reads
      const pool =
        category === "all"
          ? allCacheEntry!.articles
          : newsCache.get(category)!.articles;

      const filtered = applyTimeFilter(pool, timeRange);
      return NextResponse.json({ success: true, news: filtered.slice(0, 20), cached: true });
    }

    // -------------------------------------------------------------------
    // Cache miss / forced refresh — check sync freshness then hit Firestore
    // -------------------------------------------------------------------
    let syncNeeded = false;
    let isDbEmpty  = false;

    try {
      const doc = await adminDb.collection("metadata").doc("news_sync").get();
      if (!doc.exists) {
        syncNeeded = true;
        isDbEmpty  = true;
      } else {
        const data = doc.data();
        const lastSyncedAt = data?.lastSyncedAt;
        if (!lastSyncedAt) {
          syncNeeded = true;
          isDbEmpty  = true;
        } else {
          const age = Date.now() - new Date(lastSyncedAt).getTime();
          if (age > 6 * 3600_000) syncNeeded = true; // stale after 6 h
        }
      }
    } catch (metaErr) {
      console.error("Error reading sync metadata:", metaErr);
      const sampleSnap = await adminDb.collection("legal_news").limit(1).get();
      if (sampleSnap.empty) { syncNeeded = true; isDbEmpty = true; }
    }

    if (syncNeeded) {
      if (isDbEmpty) {
        console.log("DB empty — running synchronous news sync...");
        await syncNewsWithRss();
      } else {
        console.log("News stale — running background sync...");
        syncNewsWithRss().catch((err) => console.error("Background sync error:", err));
      }
      // Clear stale cache after a sync
      newsCache.delete("all");
      newsCache.delete(category);
    }

    // Fetch from Firestore and populate cache
    const FETCH_LIMIT = 60;
    let query: any = adminDb.collection("legal_news").orderBy("publishedAt", "desc");
    if (category !== "all") {
      query = query.where("category", "==", category);
    }
    const newsSnap = await query.limit(FETCH_LIMIT).get();

    const articles: any[] = [];
    newsSnap.forEach((doc: any) => articles.push({ id: doc.id, ...doc.data() }));

    // Populate cache
    const entry: CacheEntry = { articles, fetchedAt: Date.now() };
    newsCache.set(category, entry);
    if (category === "all") {
      newsCache.set("all", entry);
    }

    const filtered = applyTimeFilter(articles, timeRange);
    return NextResponse.json({ success: true, news: filtered.slice(0, 20), cached: false });

  } catch (error: any) {
    console.error("API News error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch legal news" },
      { status: 500 }
    );
  }
}
