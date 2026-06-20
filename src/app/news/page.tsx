"use client";

import React, { useState, useEffect } from "react";
import {
  Newspaper,
  Calendar,
  Activity,
  ExternalLink,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

const CATEGORIES = [
  { id: "all", name: "All Categories" },
  { id: "constitutional", name: "Constitutional Law" },
  { id: "corporate", name: "Corporate Law" },
  { id: "tax", name: "Tax Law" },
  { id: "criminal", name: "Criminal Law" },
  { id: "civil", name: "Civil Law" },
  { id: "contract", name: "Contract Law" },
  { id: "labour", name: "Labour & Employment" },
  { id: "digital-privacy", name: "Digital & Privacy Law" },
  { id: "ip", name: "Intellectual Property" },
  { id: "consumer", name: "Consumer Protection" },
  { id: "environment", name: "Environment Law" },
  { id: "banking-finance", name: "Banking & Finance" },
];

const TIME_RANGES = [
  { id: "all", name: "All Time" },
  { id: "24h", name: "Last 24 Hours" },
  { id: "week", name: "Last Week" },
  { id: "month", name: "Last Month" },
];

export default function LegalNews() {
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  
  // Filter states
  const [category, setCategory] = useState("all");
  const [timeRange, setTimeRange] = useState("all");

  const fetchNews = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        category,
        timeRange,
      });
      const res = await fetch(`/api/news?${query.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setNews(data.news);
      }
    } catch (error) {
      console.error("Error loading news:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      // force=true bypasses the server cache and fetches fresh data
      const query = new URLSearchParams({ category, timeRange, force: "true" });
      const res = await fetch(`/api/news?${query.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setNews(data.news);
      }
    } catch (err) {
      console.error("Error triggering manual sync:", err);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, [category, timeRange]);

  const getCategoryLabel = (catId: string) => {
    return CATEGORIES.find((c) => c.id === catId)?.name || catId;
  };

  const formatPublishDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
            Latest Legal News
          </h1>
          <p className="text-text-muted text-sm mt-1 font-light">
            Stay updated with real-time legal developments, statutory amendments, and key judgments in India.
          </p>
        </div>
        <button
          onClick={handleManualSync}
          disabled={syncing || loading}
          className="self-start md:self-auto px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync Live News"}
        </button>
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-card-bg border border-border-color p-4 rounded-xl">
        {/* Category Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Law Category</label>
          <div className="relative">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-background border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none appearance-none transition-colors"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
          </div>
        </div>

        {/* Time Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">Publish Time</label>
          <div className="relative">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full bg-background border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none appearance-none transition-colors"
            >
              {TIME_RANGES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
          </div>
        </div>
      </div>

      {/* News Feed */}
      <div className="space-y-6">
        {loading && (
          <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[300px] animate-pulse-gold">
            <Activity className="w-10 h-10 text-accent-gold animate-spin" />
            <p className="text-sm text-text-muted font-light">Retrieving legal briefs...</p>
          </div>
        )}

        {!loading && news.length === 0 && (
          <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
            <Newspaper className="w-12 h-12 text-accent-gold/40" />
            <h3 className="font-semibold text-foreground">No Articles Match Filters</h3>
            <p className="text-xs text-text-muted max-w-sm font-light">
              Try adjusting your category or time filters, or click "Sync Live News" to fetch recent legal briefs.
            </p>
          </div>
        )}

        {!loading && news.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {news.map((item) => (
              <div
                key={item.id || item.guid}
                className="glass-card p-6 rounded-xl flex flex-col justify-between hover:border-accent-gold/40 transition-all border border-border-color"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[9px] font-semibold px-2 py-0.5 rounded border border-purple-400/20 text-purple-400 bg-purple-400/10 uppercase tracking-wider">
                      {getCategoryLabel(item.category)}
                    </span>
                  </div>

                  <h3 className="font-semibold text-base text-foreground leading-snug hover:text-accent-gold transition-colors">
                    {item.title}
                  </h3>
                  
                  {item.summary && (
                    <p className="text-xs text-text-muted font-light leading-relaxed">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="border-t border-border-color/60 pt-4 mt-4 flex items-center justify-between text-[10px] text-text-muted font-light">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatPublishDate(item.publishedAt)}
                    </span>
                    <span>Source: <strong className="text-foreground font-medium">{item.source}</strong></span>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-gold hover:text-accent-gold-hover font-semibold flex items-center gap-1 transition"
                  >
                    Read
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
