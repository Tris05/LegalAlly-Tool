import { adminDb } from "@/lib/firebase-admin";

export const CATEGORY_MAP: Record<string, { name: string; query: string }> = {
  constitutional: {
    name: "Constitutional Law",
    query: "indian constitutional law",
  },
  corporate: {
    name: "Corporate Law",
    query: "indian corporate law",
  },
  tax: {
    name: "Tax Law",
    query: "indian tax law",
  },
  criminal: {
    name: "Criminal Law",
    query: "indian criminal law",
  },
  civil: {
    name: "Civil Law",
    query: "indian civil law",
  },
  contract: {
    name: "Contract Law",
    query: "indian contract law",
  },
  labour: {
    name: "Labour & Employment",
    query: "indian labour and employment law",
  },
  "digital-privacy": {
    name: "Digital & Privacy Law",
    query: "indian digital and privacy law",
  },
  ip: {
    name: "Intellectual Property",
    query: "indian intellectual property law",
  },
  consumer: {
    name: "Consumer Protection",
    query: "indian consumer protection law",
  },
  environment: {
    name: "Environment Law",
    query: "indian environment law",
  },
  "banking-finance": {
    name: "Banking & Finance",
    query: "indian banking and finance law",
  },
};

function cleanXmlString(str: string): string {
  if (!str) return "";
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1") // Strip CDATA tags
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/<[^>]*>/g, "") // Strip HTML tags
    .trim();
}

function parseRssXml(xmlText: string, category: string): any[] {
  const items: any[] = [];
  const itemSplits = xmlText.split("<item>");
  
  for (let i = 1; i < itemSplits.length; i++) {
    const itemXml = itemSplits[i].split("</item>")[0];
    
    const titleMatch = itemXml.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const descriptionMatch = itemXml.match(/<description>([\s\S]*?)<\/description>/);
    const sourceMatch = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/);
    const guidMatch = itemXml.match(/<guid[^>]*>([\s\S]*?)<\/guid>/);

    const guid = guidMatch ? cleanXmlString(guidMatch[1]) : `gen_${Date.now()}_${i}`;
    const fullTitle = titleMatch ? cleanXmlString(titleMatch[1]) : "";
    let title = fullTitle;
    let sourceName = sourceMatch ? cleanXmlString(sourceMatch[1]) : "Google News";
    
    if (fullTitle.includes(" - ")) {
      const parts = fullTitle.split(" - ");
      sourceName = parts.pop() || sourceName;
      title = parts.join(" - ");
    }

    items.push({
      guid: guid,
      title: title,
      summary: descriptionMatch ? cleanXmlString(descriptionMatch[1]) : "",
      source: sourceName,
      url: linkMatch ? cleanXmlString(linkMatch[1]) : "",
      category: category,
      publishedAt: pubDateMatch ? new Date(pubDateMatch[1]).toISOString() : new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    });
  }
  return items;
}

async function cleanupOldArticles(daysToKeep: number = 30) {
  try {
    const cutOffDate = new Date();
    cutOffDate.setDate(cutOffDate.getDate() - daysToKeep);
    const cutOffIso = cutOffDate.toISOString();
    
    const expiredSnap = await adminDb.collection("legal_news")
      .where("publishedAt", "<", cutOffIso)
      .get();
      
    if (expiredSnap.empty) {
      return;
    }
    
    console.log(`Cleaning up ${expiredSnap.size} expired legal news articles older than ${daysToKeep} days...`);
    const batch = adminDb.batch();
    expiredSnap.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    console.log("Cleanup completed successfully.");
  } catch (err) {
    console.error("Error cleaning up expired articles:", err);
  }
}

export async function syncNewsWithRss(): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    console.log("Starting legal news RSS sync job...");
    let totalItemsAdded = 0;
    
    // Process each category
    const categories = Object.keys(CATEGORY_MAP);
    
    for (const catId of categories) {
      const { query } = CATEGORY_MAP[catId];
      const encodedQuery = encodeURIComponent(query);
      const googleRssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=en-IN&gl=IN&ceid=IN:en`;
      
      try {
        const response = await fetch(googleRssUrl);
        if (!response.ok) {
          console.error(`Failed to fetch RSS for ${catId}: ${response.statusText}`);
          continue;
        }
        
        const xmlText = await response.text();
        const items = parseRssXml(xmlText, catId);
        
        // Take top 30 articles from this fetch to store
        const itemsToSave = items.slice(0, 30);
        if (itemsToSave.length === 0) continue;
        
        // Save to firestore
        const batch = adminDb.batch();
        for (const item of itemsToSave) {
          const docId = item.guid.replace(/\//g, "_");
          const docRef = adminDb.collection("legal_news").doc(docId);
          batch.set(docRef, item, { merge: true });
        }
        await batch.commit();
        totalItemsAdded += itemsToSave.length;
        console.log(`Synced ${itemsToSave.length} articles for category: ${catId}`);
      } catch (err) {
        console.error(`Error syncing category ${catId}:`, err);
      }
    }
    
    // Clean up articles older than 30 days
    await cleanupOldArticles(30);
    
    // Update metadata document
    await adminDb.collection("metadata").doc("news_sync").set({
      lastSyncedAt: new Date().toISOString(),
      status: "success",
      totalCount: totalItemsAdded
    }, { merge: true });
    
    console.log(`Legal news RSS sync completed. Total articles synced: ${totalItemsAdded}`);
    return { success: true, count: totalItemsAdded };
  } catch (error: any) {
    console.error("RSS Sync Job failed:", error);
    try {
      await adminDb.collection("metadata").doc("news_sync").set({
        lastSyncedAt: new Date().toISOString(),
        status: "failed",
        error: error.message || "Unknown error"
      }, { merge: true });
    } catch (dbErr) {
      console.error("Failed to write error metadata:", dbErr);
    }
    return { success: false, count: 0, error: error.message };
  }
}
