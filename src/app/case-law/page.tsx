"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Scale,
  Activity,
  Award,
  BookOpen,
  ArrowRight,
  GitCompare,
  Sparkles,
  AlertCircle,
  Calendar,
  UserCheck,
  FileText,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  Play,
  Pause,
  RefreshCw
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

const PRESETS = [
  "Article 32",
  "Income Tax",
  "Public Safety",
  "Certiorari",
  "Bombay",
];

interface Judgment {
  id: string;
  case_name: string;
  court: string;
  date: string;
  judges: string;
  summary: string;
  judgment?: string;
  sections: string[];
  articles: string[];
  acts: string[];
  isEnriched: boolean;
  score?: number;
  enrichment?: {
    legal_issues: string[];
    holding: string;
    ratio_decidendi: string;
    legal_principles: string[];
  };
}

export default function CaseLawSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [searchResults, setSearchResults] = useState<Judgment[]>([]);
  const [selectedJudgment, setSelectedJudgment] = useState<Judgment | null>(null);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState("");
  const pageSize = 8;

  // Search Mode State
  const [searchMode, setSearchMode] = useState<"keyword" | "semantic">("keyword");

  // Re-trigger search when searchMode changes and a query exists
  useEffect(() => {
    if (query.trim()) {
      handleSearch(query, 1);
    }
  }, [searchMode]);

  const handleSearch = async (searchQuery: string, page = 1) => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError("");
    setSelectedJudgment(null);

    try {
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "search",
          query: searchQuery,
          page: page,
          page_size: pageSize,
          search_mode: searchMode
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to search judgments");
      }

      setSearchResults(data.results || []);
      setTotalResults(data.total || 0);
      setCurrentPage(page);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while searching.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCase = async (id: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "get",
          id: id
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to fetch judgment details");
      }

      setSelectedJudgment(data.judgment);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load case details.");
    } finally {
      setLoading(false);
    }
  };

  const handleEnrichCase = async () => {
    if (!selectedJudgment) return;

    setEnriching(true);
    setError("");

    try {
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "enrich",
          id: selectedJudgment.id
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to enrich case precedents");
      }

      setSelectedJudgment(data.judgment);

      // Update in results list too
      setSearchResults(prev =>
        prev.map(item => (item.id === selectedJudgment.id ? data.judgment : item))
      );
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Enrichment failed. Check model configuration.");
    } finally {
      setEnriching(false);
    }
  };

  const renderHolding = (holding: any) => {
    if (!holding) return "Not Available";
    if (typeof holding === "string") return holding;
    if (typeof holding === "object") {
      if (holding.main_ruling) {
        return (
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground text-xs">{holding.main_ruling}</p>
            {holding.reasoning && (
              <p className="text-[11px] text-text-muted font-light leading-relaxed">
                {holding.reasoning}
              </p>
            )}
          </div>
        );
      }
      return Object.values(holding).filter(v => typeof v === "string").join(" ");
    }
    return String(holding);
  };

  const renderRatio = (ratio: any) => {
    if (!ratio) return "Not Available";
    if (typeof ratio === "string") return `"${ratio}"`;
    if (typeof ratio === "object") {
      if (ratio.core_principle) {
        return (
          <div className="space-y-1.5">
            <p className="font-medium italic text-foreground text-sm">"{ratio.core_principle}"</p>
            {ratio.key_analysis && (
              <p className="text-[11px] text-text-muted font-light not-italic leading-relaxed">
                {ratio.key_analysis}
              </p>
            )}
          </div>
        );
      }
      return `"${Object.values(ratio).filter(v => typeof v === "string").join(" ")}"`;
    }
    return `"${String(ratio)}"`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query, 1);
  };

  const totalPages = Math.ceil(totalResults / pageSize);

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
            Case Law & Precedent Search
          </h1>
          <p className="text-text-muted text-sm mt-1 font-light">
            Query over 6,900 Supreme Court and High Court judgments, extract precedent-style ratio-decidendi, and view verified legal principles.
          </p>
        </div>
        <Link
          href="/case-law/admin"
          className="bg-card-bg border border-border-color hover:border-accent-gold text-text-muted hover:text-foreground px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer select-none"
        >
          <Activity className="w-3.5 h-3.5 text-accent-gold" />
          Database Admin
        </Link>
      </div>

      <div className="space-y-6">
        {/* Search Input bar */}
        <div className="glass-card p-6 rounded-xl space-y-4">
          <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 flex items-center bg-card-bg border border-border-color focus-within:border-accent-gold rounded-lg px-3 py-2.5 transition-colors">
              <Search className="w-5 h-5 text-text-muted mr-2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setError("");
                }}
                placeholder="Search by title, act name, sections (e.g. Income Tax, Article 32, Section 66)..."
                className="bg-transparent text-sm w-full outline-none text-foreground placeholder:text-text-muted"
              />
            </div>

            {/* Search Mode Toggle */}
            <div className="flex items-center gap-1.5 bg-card-bg/60 border border-border-color p-1 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setSearchMode("keyword")}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-all cursor-pointer select-none ${searchMode === "keyword"
                    ? "bg-accent-gold/20 text-accent-gold border border-accent-gold/15"
                    : "text-text-muted hover:text-foreground border border-transparent"
                  }`}
              >
                Keyword Match
              </button>
              <button
                type="button"
                onClick={() => setSearchMode("semantic")}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer select-none ${searchMode === "semantic"
                    ? "bg-accent-gold/20 text-accent-gold border border-accent-gold/15"
                    : "text-text-muted hover:text-foreground border border-transparent"
                  }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-accent-gold" /> Concept (Semantic)
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || enriching || !query.trim()}
              className="btn-gold-gradient px-6 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {loading ? <Activity className="w-4 h-4 animate-spin" /> : "Search Cases"}
            </button>
          </form>

          {/* Quick presets */}
          <div className="space-y-1.5">
            <p className="text-[10px] text-text-muted uppercase font-semibold tracking-wider">Common Keywords</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setQuery(preset);
                    handleSearch(preset, 1);
                  }}
                  className="text-xs px-3 py-1 rounded-full bg-card-bg border border-border-color hover:border-accent-gold/40 text-text-muted hover:text-foreground transition-all"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-950/20 border border-red-800/40 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-xs text-red-400 font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Loading Overlay for full screen state changes */}
        {enriching && (
          <div className="glass-card p-12 rounded-xl text-center space-y-6 flex flex-col items-center justify-center min-h-[400px]">
            <div className="relative">
              <Activity className="w-16 h-16 text-accent-gold animate-spin" />
              <Sparkles className="w-6 h-6 text-accent-gold absolute -top-1 -right-1 animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-lg text-foreground text-gold-gradient">Enriching Judgment with AI...</h3>
              <p className="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
                Gemini is verifying case metadata, extracting core issues, formulating the ratio decidendi as a binding precedent, and parsing key legal principles. This may take up to 15 seconds.
              </p>
            </div>
          </div>
        )}

        {/* Main Work Area */}
        {!enriching && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* LEFT / RESULTS PANEL */}
            {searchResults.length > 0 && !selectedJudgment && (
              <div className="lg:col-span-12 space-y-4">
                <div className="flex justify-between items-center text-xs text-text-muted px-1">
                  <span>Found {totalResults} matching case records</span>
                  <span>Page {currentPage} of {totalPages}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {searchResults.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleSelectCase(item.id)}
                      className={`glass-card p-5 rounded-xl cursor-pointer hover:border-accent-gold/40 transition-all space-y-3 relative group ${item.isEnriched ? "border-accent-gold/20" : "border-border-color"
                        }`}
                    >
                      <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5">
                        {item.isEnriched && (
                          <span className="flex items-center gap-1 text-[9px] text-accent-gold font-bold uppercase tracking-wider bg-accent-gold/15 px-2 py-0.5 rounded-full border border-accent-gold/20">
                            <Sparkles className="w-2.5 h-2.5" /> Enriched
                          </span>
                        )}
                        {item.score !== undefined && (
                          <span className="text-[9px] text-accent-gold font-semibold bg-accent-gold/10 px-2 py-0.5 rounded-full border border-accent-gold/15">
                            Score: {item.score.toFixed(3)}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 pr-24">
                        <span className="text-[10px] text-accent-gold font-semibold uppercase tracking-wider bg-accent-gold/10 px-2 py-0.5 rounded border border-accent-gold/15">
                          {item.court}
                        </span>
                        <h3 className="font-semibold text-sm text-foreground mt-1 group-hover:text-accent-gold transition-colors line-clamp-2">
                          {item.case_name}
                        </h3>
                      </div>

                      <p className="text-xs text-text-muted line-clamp-3 font-light leading-relaxed">
                        {item.summary}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {item.acts?.slice(0, 2).map((act, i) => (
                          <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-card-bg border border-border-color text-text-muted">
                            {act}
                          </span>
                        ))}
                        {item.date && item.date !== "Unknown Date" && (
                          <span className="text-[9px] ml-auto text-text-muted flex items-center gap-1 font-light">
                            <Calendar className="w-3 h-3" /> {item.date}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-4 pt-4">
                    <button
                      onClick={() => handleSearch(query, currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg bg-card-bg border border-border-color hover:border-accent-gold disabled:opacity-40 disabled:hover:border-border-color transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4 text-foreground" />
                    </button>
                    <span className="text-xs text-text-muted">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => handleSearch(query, currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg bg-card-bg border border-border-color hover:border-accent-gold disabled:opacity-40 disabled:hover:border-border-color transition-colors"
                    >
                      <ChevronRight className="w-4 h-4 text-foreground" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* DETAIL VIEW (If a judgment is selected) */}
            {selectedJudgment && (
              <div className="lg:col-span-12 space-y-6">

                {/* Back Button and action row */}
                <div className="flex items-center justify-between gap-3">
                  <button
                    onClick={() => {
                      setSelectedJudgment(null);
                      // Refresh search results to show update
                      handleSearch(query, currentPage);
                    }}
                    className="text-xs font-semibold text-accent-gold flex items-center gap-1 hover:underline"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back to Search Results
                  </button>

                  {!selectedJudgment.isEnriched && (
                    <button
                      onClick={handleEnrichCase}
                      className="btn-gold-gradient px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Enrich with AI Precedent
                    </button>
                  )}
                </div>

                {/* Case Header Details Card */}
                <div className="glass-card p-6 rounded-xl space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-color pb-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-accent-gold font-bold uppercase tracking-wider bg-accent-gold/10 px-2.5 py-0.5 rounded-full border border-accent-gold/20">
                          {selectedJudgment.court}
                        </span>
                        {selectedJudgment.isEnriched && (
                          <span className="text-xs text-teal-400 font-bold uppercase tracking-wider bg-teal-950/20 px-2.5 py-0.5 rounded-full border border-teal-800/30 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Enriched Precedent
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl font-semibold text-foreground leading-snug">
                        {selectedJudgment.case_name}
                      </h2>
                    </div>
                    <Award className="w-7 h-7 text-accent-gold shrink-0 mt-1" />
                  </div>

                  {/* Metadata fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-card-bg/60 border border-border-color rounded-lg space-y-1">
                      <p className="text-text-muted font-light flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-accent-gold" /> Judgment Date
                      </p>
                      <p className="font-semibold text-foreground">{selectedJudgment.date || "Not Available"}</p>
                    </div>
                    <div className="p-3 bg-card-bg/60 border border-border-color rounded-lg space-y-1">
                      <p className="text-text-muted font-light flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-accent-gold" /> Bench Composition
                      </p>
                      <p className="font-semibold text-foreground line-clamp-1">{selectedJudgment.judges || "Not Available"}</p>
                    </div>
                    <div className="p-3 bg-card-bg/60 border border-border-color rounded-lg space-y-1">
                      <p className="text-text-muted font-light flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-accent-gold" /> Jurisdiction
                      </p>
                      <p className="font-semibold text-foreground">{selectedJudgment.court}</p>
                    </div>
                  </div>

                  {/* Badges for Acts, Sections, Articles */}
                  <div className="flex flex-wrap gap-4 pt-2 border-t border-border-color/50 text-xs">
                    {selectedJudgment.acts?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-text-muted font-light">Acts:</span>
                        {selectedJudgment.acts.map((act, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-card-bg border border-border-color font-medium text-foreground">
                            {act}
                          </span>
                        ))}
                      </div>
                    )}
                    {selectedJudgment.sections?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-text-muted font-light">Sections:</span>
                        {selectedJudgment.sections.map((sec, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-accent-gold/10 border border-accent-gold/20 font-medium text-accent-gold">
                            Sec {sec}
                          </span>
                        ))}
                      </div>
                    )}
                    {selectedJudgment.articles?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-text-muted font-light">Articles:</span>
                        {selectedJudgment.articles.map((art, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-teal-950/20 border border-teal-800/30 font-medium text-teal-300">
                            Art {art}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Case Summary Panel */}
                <div className="glass-card p-6 rounded-xl space-y-3">
                  <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider flex items-center gap-1">
                    <FileText className="w-4 h-4 text-accent-gold" /> Case Summary
                  </h4>
                  <p className="text-sm text-foreground/90 leading-relaxed font-light">
                    {selectedJudgment.summary}
                  </p>
                </div>

                {/* AI-Enriched Precedent Analysis Area */}
                {selectedJudgment.isEnriched && selectedJudgment.enrichment && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Issues and Holdings */}
                    <div className="space-y-6">

                      {/* Legal Issues */}
                      <div className="glass-card p-6 rounded-xl space-y-3">
                        <h4 className="text-xs text-accent-gold font-semibold uppercase tracking-wider flex items-center gap-1">
                          <Compass className="w-4 h-4" /> Legal Issues Handled
                        </h4>
                        <div className="space-y-2.5">
                          {selectedJudgment.enrichment.legal_issues.map((issue, i) => (
                            <div key={i} className="flex gap-2 text-xs text-foreground/90 leading-relaxed font-light">
                              <span className="text-accent-gold font-semibold">{i + 1}.</span>
                              <p>{issue}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Holding */}
                      <div className="glass-card p-6 rounded-xl space-y-3">
                        <h4 className="text-xs text-teal-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                          <Scale className="w-4 h-4" /> Final Holding
                        </h4>
                        <div className="text-xs text-foreground/90 leading-relaxed font-light pl-3 border-l-2 border-teal-500 bg-teal-950/10 py-1 rounded-r">
                          {renderHolding(selectedJudgment.enrichment.holding)}
                        </div>
                      </div>

                    </div>

                    {/* Precedent Ratio Decidendi and principles */}
                    <div className="space-y-6">

                      {/* Ratio Decidendi Precedent Card */}
                      <div className="glass-card p-6 rounded-xl border border-accent-gold/30 bg-gradient-to-br from-card-bg to-accent-gold/5 space-y-3">
                        <h4 className="text-xs text-accent-gold font-semibold uppercase tracking-wider flex items-center gap-1.5">
                          <Award className="w-4 h-4" /> Ratio Decidendi (Precedent formulation)
                        </h4>
                        <div className="text-sm text-foreground leading-relaxed">
                          {renderRatio(selectedJudgment.enrichment.ratio_decidendi)}
                        </div>
                        <p className="text-[10px] text-text-muted leading-relaxed font-light">
                          *Formatted as a generic proposition of law to guide future judicial reviews.
                        </p>
                      </div>

                      {/* Indexable Legal Principles */}
                      <div className="glass-card p-6 rounded-xl space-y-3">
                        <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider flex items-center gap-1">
                          <GitCompare className="w-4 h-4 text-accent-gold" /> Indexable Legal Principles
                        </h4>
                        <div className="space-y-3">
                          {selectedJudgment.enrichment.legal_principles.map((princ, i) => (
                            <div
                              key={i}
                              className="p-3 bg-card-bg/40 border border-border-color rounded-lg flex items-start gap-3"
                            >
                              <span className="w-5 h-5 rounded-full bg-accent-gold/10 border border-accent-gold/20 flex items-center justify-center text-xs text-accent-gold font-semibold shrink-0">
                                {i + 1}
                              </span>
                              <p className="text-xs text-foreground/90 font-light leading-relaxed">
                                {princ}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>

                  </div>
                )}

                {/* Un-enriched AI CTA Banner */}
                {!selectedJudgment.isEnriched && (
                  <div className="glass-card p-8 rounded-xl border border-accent-gold/20 bg-gradient-to-r from-card-bg via-accent-gold/5 to-card-bg text-center space-y-4">
                    <Sparkles className="w-10 h-10 text-accent-gold mx-auto animate-pulse" />
                    <div className="space-y-1">
                      <h4 className="font-semibold text-foreground text-sm text-gold-gradient">Legal Precedent Analysis Available</h4>
                      <p className="text-xs text-text-muted max-w-lg mx-auto font-light leading-relaxed">
                        Use Gemini to extract the ratio decidendi formulated as a forward-looking precedent, identify core issues, and structure indexable legal principles for this case.
                      </p>
                    </div>
                    <button
                      onClick={handleEnrichCase}
                      className="btn-gold-gradient px-6 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 mx-auto"
                    >
                      <Sparkles className="w-4 h-4" /> Enrich Case with AI Precedent
                    </button>
                  </div>
                )}

                {/* Raw Judgment Text Viewer */}
                <div className="glass-card p-6 rounded-xl space-y-3">
                  <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider flex items-center gap-1">
                    <BookOpen className="w-4 h-4 text-accent-gold" /> Original Judgment Text (Excerpt)
                  </h4>
                  <div className="max-h-80 overflow-y-auto bg-card-bg/60 p-4 border border-border-color rounded-lg text-[11px] font-mono text-foreground/80 leading-relaxed whitespace-pre-wrap">
                    {selectedJudgment.judgment || "Raw text load error or not available."}
                  </div>
                </div>

              </div>
            )}

            {/* EMPTY WELCOME PANEL */}
            {!searchResults.length && !selectedJudgment && !loading && (
              <div className="lg:col-span-12 glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[350px]">
                <Scale className="w-12 h-12 text-accent-gold/40" />
                <div className="space-y-1.5">
                  <h3 className="font-semibold text-foreground">Precedent Database Index</h3>
                  <p className="text-xs text-text-muted max-w-md mx-auto font-light leading-relaxed">
                    Search over 6,900 case law records by keywords, citations, act references (like Section 212 of City of Bombay Act) or writ application types.
                  </p>
                </div>
              </div>
            )}

            {/* LOADING SEARCH SPINNER */}
            {loading && !enriching && (
              <div className="lg:col-span-12 glass-card p-12 rounded-xl text-center space-y-6 flex flex-col items-center justify-center min-h-[350px] animate-pulse-gold">
                <Activity className="w-12 h-12 text-accent-gold animate-spin" />
                <div className="space-y-1">
                  <h3 className="font-semibold text-foreground">Querying Precedents...</h3>
                  <p className="text-xs text-text-muted max-w-sm mx-auto font-light">
                    Searching case index references, pulling summaries, and resolving judicial citations. Please wait.
                  </p>
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </DashboardShell>
  );
}
