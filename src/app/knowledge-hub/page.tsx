"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  BookOpen,
  Activity,
  CheckCircle,
  HelpCircle,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Database,
  Sparkles,
  RefreshCw,
  Sliders,
  Briefcase,
  Play,
  Pause,
  AlertCircle,
  FileText
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

interface Act {
  act_id: string;
  title: string;
  act_id_original: string;
  enactment_date: string;
  description: string;
  enrichedSectionCount?: number;
}

interface LawSection {
  section_id: string;
  act_id: string;
  act_title: string;
  container_type: string;
  container_id: string;
  container_title: string;
  section_number: string;
  section_title: string;
  original_text: string;
  isEnriched: boolean;
  explanation?: string;
  example?: string;
  businessImpact?: string;
  keyTakeaways?: string[];
  importantTerms?: { term: string; meaning: string }[];
  score?: number;
}

export default function KnowledgeHub() {
  // Navigation & View Mode
  const [viewMode, setViewMode] = useState<"browse" | "search" | "compare" | "admin">("browse");
  
  // Data States
  const [acts, setActs] = useState<Act[]>([]);
  const [selectedActId, setSelectedActId] = useState<string>("");
  const [sections, setSections] = useState<LawSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [activeSection, setActiveSection] = useState<LawSection | null>(null);
  const [relatedSections, setRelatedSections] = useState<any[]>([]);
  
  // Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<LawSection[]>([]);
  // Acts sidebar filter
  const [actFilter, setActFilter] = useState("");
  
  // Compare States
  const [leftActId, setLeftActId] = useState("");
  const [leftSections, setLeftSections] = useState<LawSection[]>([]);
  const [leftSectionId, setLeftSectionId] = useState("");
  
  const [rightActId, setRightActId] = useState("");
  const [rightSections, setRightSections] = useState<LawSection[]>([]);
  const [rightSectionId, setRightSectionId] = useState("");
  
  const [comparing, setComparing] = useState(false);
  const [compareLeft, setCompareLeft] = useState<LawSection | null>(null);
  const [compareRight, setCompareRight] = useState<LawSection | null>(null);
  const [compareError, setCompareError] = useState("");

  // Loading States
  const [actsLoading, setActsLoading] = useState(false);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [singleEnriching, setSingleEnriching] = useState(false);
  
  // Admin Sync / Seeding & Enrichment States
  const [syncStatus, setSyncStatus] = useState<any>({ status: "idle", progress: 0, total: 0, message: "" });
  const [syncLoading, setSyncLoading] = useState(false);
  const [enrichStats, setEnrichStats] = useState({ totalCount: 0, enrichedCount: 0, remainingCount: 0 });
  const [enriching, setEnriching] = useState(false);
  const [enrichBatchSize, setEnrichBatchSize] = useState(5);
  const [adminError, setAdminError] = useState("");

  // Ref to hold enriching state for the loop
  const enrichingRef = useRef(false);

  // Initial Load: Fetch Acts and Sync Stats
  useEffect(() => {
    fetchActs();
    fetchEnrichStats();
    fetchSyncStatus();
  }, []);

  // Sync Status Polling during seeding
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (syncStatus.status === "seeding_acts" || syncStatus.status === "seeding_sections") {
      interval = setInterval(() => {
        fetchSyncStatus();
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [syncStatus.status]);

  // Load sections when compare Acts change
  useEffect(() => {
    if (leftActId) {
      fetch(`/api/knowledge-hub?action=browse_sections&act_id=${leftActId}`)
        .then(res => res.json())
        .then(data => { if (data.success) setLeftSections(data.sections); });
    } else {
      setLeftSections([]);
      setLeftSectionId("");
    }
  }, [leftActId]);

  useEffect(() => {
    if (rightActId) {
      fetch(`/api/knowledge-hub?action=browse_sections&act_id=${rightActId}`)
        .then(res => res.json())
        .then(data => { if (data.success) setRightSections(data.sections); });
    } else {
      setRightSections([]);
      setRightSectionId("");
    }
  }, [rightActId]);

  const fetchActs = async () => {
    setActsLoading(true);
    try {
      const res = await fetch("/api/knowledge-hub?action=browse_acts");
      const data = await res.json();
      if (data.success) {
        setActs(data.acts);
      }
    } catch (e) {
      console.error("Failed to load acts:", e);
    } finally {
      setActsLoading(false);
    }
  };

  const fetchSyncStatus = async () => {
    try {
      const res = await fetch("/api/knowledge-hub/sync");
      const data = await res.json();
      if (data.success && data.status) {
        setSyncStatus(data.status);
      }
    } catch (e) {
      console.error("Failed to load sync status:", e);
    }
  };

  const fetchEnrichStats = async () => {
    try {
      const res = await fetch("/api/knowledge-hub/enrich");
      const data = await res.json();
      if (data.success) {
        setEnrichStats({
          totalCount: data.totalCount,
          enrichedCount: data.enrichedCount,
          remainingCount: data.remainingCount
        });
      }
    } catch (e) {
      console.error("Failed to fetch enrichment stats:", e);
    }
  };

  const selectAct = async (actId: string) => {
    if (selectedActId === actId) {
      // Toggle accordion
      setSelectedActId("");
      setSections([]);
      return;
    }
    setSelectedActId(actId);
    setSectionsLoading(true);
    try {
      const res = await fetch(`/api/knowledge-hub?action=browse_sections&act_id=${actId}`);
      const data = await res.json();
      if (data.success) {
        setSections(data.sections);
      }
    } catch (e) {
      console.error("Failed to load sections:", e);
    } finally {
      setSectionsLoading(false);
    }
  };

  const selectSection = async (sectionId: string) => {
    setSelectedSectionId(sectionId);
    
    // Check if the section is already available locally in sections list or searchResults
    const localSec = sections.find(s => s.section_id === sectionId) || searchResults.find(s => s.section_id === sectionId);
    
    if (localSec) {
      setActiveSection(localSec);
      setDetailLoading(false);
      if (!localSec.isEnriched) {
        setSingleEnriching(true);
      }
    } else {
      setActiveSection(null);
      setDetailLoading(true);
    }
    
    setRelatedSections([]);
    try {
      const res = await fetch(`/api/knowledge-hub?action=section_details&section_id=${sectionId}`);
      const data = await res.json();
      if (data.success) {
        setActiveSection(data.section);
        setRelatedSections(data.relatedSections || []);
      }
    } catch (e) {
      console.error("Failed to load section details:", e);
    } finally {
      setDetailLoading(false);
      setSingleEnriching(false);
    }
  };

  const handleSingleEnrich = async (sectionId: string) => {
    setSingleEnriching(true);
    try {
      const res = await fetch(`/api/knowledge-hub/enrich?section_id=${sectionId}`, {
        method: "POST"
      });
      const data = await res.json();
      if (data.success && data.enrichedCount > 0) {
        // Refresh details for the selected section
        await selectSection(sectionId);
        // Refresh acts to update sorting and sections list
        await fetchActs();
        // Reload sections list if we have an active act selected
        if (selectedActId) {
          const secsRes = await fetch(`/api/knowledge-hub?action=browse_sections&act_id=${selectedActId}`);
          const secsData = await secsRes.json();
          if (secsData.success) {
            setSections(secsData.sections);
          }
        }
        // Refresh stats
        fetchEnrichStats();
      } else {
        alert(data.error || "Enrichment failed. Check server console.");
      }
    } catch (e: any) {
      console.error("Single section enrichment failed:", e);
      alert("Failed to connect to enrichment server.");
    } finally {
      setSingleEnriching(false);
    }
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    setViewMode("search");
    setSearchResults([]);

    try {
      const res = await fetch("/api/knowledge-hub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery })
      });
      const data = await res.json();
      if (data.success) {
        setSearchResults(data.results);
      }
    } catch (e) {
      console.error("Search failed:", e);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleCompare = async () => {
    if (!leftSectionId || !rightSectionId) {
      setCompareError("Please select a section for both Column A and Column B.");
      return;
    }
    setCompareError("");
    setComparing(true);

    const localLeft = leftSections.find(s => s.section_id === leftSectionId);
    const localRight = rightSections.find(s => s.section_id === rightSectionId);

    if (localLeft) setCompareLeft(localLeft);
    if (localRight) setCompareRight(localRight);

    try {
      const res = await fetch(`/api/knowledge-hub?action=compare&leftId=${leftSectionId}&rightId=${rightSectionId}`);
      const data = await res.json();
      if (data.success) {
        setCompareLeft(data.leftSection);
        setCompareRight(data.rightSection);
      } else {
        setCompareError(data.error || "Failed to load sections for comparison.");
      }
    } catch (e: any) {
      setCompareError(e.message || "Failed to connect to server.");
    } finally {
      setComparing(false);
    }
  };

  // Seeding Handlers
  const handleSeedActs = async () => {
    setSyncLoading(true);
    setAdminError("");
    try {
      const res = await fetch("/api/knowledge-hub/sync?action=seed_acts", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        fetchSyncStatus();
      } else {
        setAdminError(data.error || "Failed to trigger acts seeding.");
      }
    } catch (err: any) {
      setAdminError(err.message || "Error communicating with sync API.");
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSeedSections = async () => {
    setSyncLoading(true);
    setAdminError("");
    try {
      const res = await fetch("/api/knowledge-hub/sync?action=seed_sections", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        fetchSyncStatus();
      } else {
        setAdminError(data.error || "Failed to trigger sections seeding.");
      }
    } catch (err: any) {
      setAdminError(err.message || "Error communicating with sync API.");
    } finally {
      setSyncLoading(false);
    }
  };

  const handleResetPipeline = async () => {
    if (!confirm("Are you sure you want to reset the AI enrichment pipeline and clear all section enrichments? This will wipe the enriched database content.")) {
      return;
    }
    setSyncLoading(true);
    setAdminError("");
    try {
      const res = await fetch("/api/knowledge-hub/enrich", { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setActiveSection(null);
        setSelectedSectionId("");
        await fetchActs();
        if (selectedActId) {
          const secsRes = await fetch(`/api/knowledge-hub?action=browse_sections&act_id=${selectedActId}`);
          const secsData = await secsRes.json();
          if (secsData.success) {
            setSections(secsData.sections);
          }
        }
        await fetchEnrichStats();
        await fetchSyncStatus();
        alert("AI enrichment pipeline has been reset successfully!");
      } else {
        setAdminError(data.error || "Failed to reset enrichment pipeline.");
      }
    } catch (err: any) {
      setAdminError(err.message || "Error communicating with reset API.");
    } finally {
      setSyncLoading(false);
    }
  };

  // Resumable Batch Enrichment Loop
  const startEnrichmentLoop = async () => {
    if (enriching) return;
    setEnriching(true);
    enrichingRef.current = true;
    setAdminError("");

    while (enrichingRef.current) {
      try {
        console.log(`Sending enrichment request with batch size: ${enrichBatchSize}`);
        const res = await fetch(`/api/knowledge-hub/enrich?batch_size=${enrichBatchSize}`, { method: "POST" });
        const data = await res.json();
        
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Enrichment request failed");
        }

        // Update counts
        await fetchEnrichStats();
        
        if (data.enrichedCount === 0) {
          // No more sections left
          enrichingRef.current = false;
          setEnriching(false);
          break;
        }

        // Minimal delay between batches
        await new Promise(r => setTimeout(r, 800));
      } catch (err: any) {
        console.error("Enrichment batch error:", err.message);
        setAdminError(`Enrichment paused due to error: ${err.message}. Saving progress, you can resume.`);
        enrichingRef.current = false;
        setEnriching(false);
        break;
      }
    }
  };

  const stopEnrichmentLoop = () => {
    enrichingRef.current = false;
    setEnriching(false);
  };

  // Highlight terms helper function
  const highlightTerms = (text: string, terms: { term: string; meaning: string }[]) => {
    if (!text || !terms || !Array.isArray(terms) || terms.length === 0) return <span>{text}</span>;

    // Filter out invalid terms to prevent crash
    const validTerms = terms.filter(t => t && typeof t.term === 'string' && t.term.trim() !== '');
    if (validTerms.length === 0) return <span>{text}</span>;

    // Escape special characters in terms
    const escapedTerms = validTerms.map(t => t.term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
    const regex = new RegExp(`\\b(${escapedTerms.join('|')})\\b`, 'gi');

    const parts = text.split(regex);
    if (parts.length === 1) return <span>{text}</span>;

    return (
      <span>
        {parts.map((part, index) => {
          const matchingTerm = validTerms.find(t => t.term.toLowerCase() === part.toLowerCase());
          if (matchingTerm) {
            return (
              <span
                key={index}
                className="relative group inline-block font-medium text-legal-highlight underline decoration-dotted decoration-indigo-400 decoration-2 cursor-pointer hover:text-[#1e3a8a] transition-all"
              >
                {part}
                {/* Floating details tooltip on hover */}
                <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50 leading-relaxed font-normal normal-case">
                  <strong className="block mb-1 text-yellow-400 text-[10px] uppercase tracking-wider font-bold">
                    {matchingTerm?.term}
                  </strong>
                  {matchingTerm?.meaning}
                  <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900"></span>
                </span>
              </span>
            );
          }
          return part;
        })}
      </span>
    );
  };

  return (
    <DashboardShell>
      {/* Title Header */}
      <div className="border-b border-border-color pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
            Indian Law Knowledge Hub
          </h1>
          <p className="text-text-muted text-sm mt-1 font-light">
            Browse and query AI-enriched legal sections with simplified explanations, key takeaways, day-to-day scenarios, and compliance impacts.
          </p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex gap-2 bg-slate-100 p-1.5 rounded-lg self-start md:self-center">
          <button
            onClick={() => setViewMode("browse")}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === "browse" ? "bg-white text-primary-accent shadow-sm" : "text-text-muted hover:text-foreground"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Browse Acts
          </button>
          <button
            onClick={() => setViewMode("compare")}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === "compare" ? "bg-white text-primary-accent shadow-sm" : "text-text-muted hover:text-foreground"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Compare Sections
          </button>
          <button
            onClick={() => {
              setViewMode("admin");
              fetchEnrichStats();
              fetchSyncStatus();
            }}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === "admin" ? "bg-white text-primary-accent shadow-sm" : "text-text-muted hover:text-foreground"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Database Admin
          </button>
        </div>
      </div>

      {/* Main search input for semantic search */}
      <div className="mt-6">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1 flex items-center bg-white border border-border-color focus-within:border-primary-accent rounded-lg px-3.5 py-2.5 transition-all shadow-sm">
            <Search className="w-5 h-5 text-text-muted mr-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sections semantically (e.g. employee salary deduction, copyright registration, public records notice, etc.)..."
              className="bg-transparent text-sm w-full outline-none text-foreground placeholder:text-text-muted"
            />
          </div>
          <button
            type="submit"
            disabled={searchLoading || !searchQuery.trim()}
            className="btn-gold-gradient px-6 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50 shrink-0 cursor-pointer"
          >
            {searchLoading ? <Activity className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Semantic Search
          </button>
        </form>
      </div>

      {/* View Screens */}
      {viewMode === "browse" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Sidebar (Acts Accordion) */}
          <div className="lg:col-span-4 space-y-3 bg-white border border-border-color p-4 rounded-xl shadow-sm max-h-[75vh] overflow-y-auto">
            <h3 className="text-xs text-text-muted font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4 text-primary-accent" />
              Statutory Acts Registry
            </h3>

            {/* Acts filter input */}
            <div className="flex items-center bg-slate-50 border border-slate-200 focus-within:border-primary-accent rounded-lg px-2.5 py-1.5 transition-all mb-2">
              <Search className="w-3.5 h-3.5 text-text-muted mr-1.5 shrink-0" />
              <input
                type="text"
                value={actFilter}
                onChange={(e) => setActFilter(e.target.value)}
                placeholder="Filter acts..."
                className="bg-transparent text-xs w-full outline-none text-foreground placeholder:text-text-muted"
              />
              {actFilter && (
                <button onClick={() => setActFilter("")} className="ml-1 text-text-muted hover:text-foreground text-[10px] cursor-pointer">✕</button>
              )}
            </div>

            {actsLoading && acts.length === 0 ? (
              <div className="py-6 text-center text-xs text-text-muted animate-pulse">Loading Acts...</div>
            ) : (
              <div className="space-y-2">
                {acts
                  .filter(act => !actFilter.trim() || act.title.toLowerCase().includes(actFilter.toLowerCase()))
                  .map((act) => {
                  const isSelected = selectedActId === act.act_id;
                  const enrichCount = act.enrichedSectionCount || 0;
                  return (
                    <div key={act.act_id} className="border border-slate-100 rounded-lg overflow-hidden transition-all">
                      <button
                        onClick={() => selectAct(act.act_id)}
                        className={`w-full text-left px-3 py-3 text-xs font-semibold flex justify-between items-center transition-colors cursor-pointer ${
                          isSelected ? "bg-slate-50 text-primary-accent border-b border-slate-100" : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <span className="leading-snug truncate pr-2" title={act.title}>{act.title}</span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          {enrichCount > 0 && (
                            <span
                              title={`${enrichCount} enriched section${enrichCount === 1 ? '' : 's'}`}
                              className="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full leading-none"
                            >
                              {enrichCount} ✦
                            </span>
                          )}
                          {isSelected ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </span>
                      </button>

                      {isSelected && (
                        <div className="bg-white p-2 space-y-1 max-h-60 overflow-y-auto border-t border-slate-50">
                          {sectionsLoading ? (
                            <div className="py-3 text-center text-[10px] text-text-muted animate-pulse">Loading sections...</div>
                          ) : sections.length === 0 ? (
                            <div className="py-2 px-2 text-[10px] text-text-muted italic">No sections found for this Act.</div>
                          ) : (
                            sections.map((sec) => (
                              <button
                                key={sec.section_id}
                                onClick={() => selectSection(sec.section_id)}
                                className={`w-full text-left px-2.5 py-2 text-[11px] rounded transition-all flex items-center justify-between cursor-pointer ${
                                  selectedSectionId === sec.section_id
                                    ? "bg-indigo-50 text-indigo-700 font-medium"
                                    : "hover:bg-slate-50 text-slate-600"
                                }`}
                              >
                                <span className="truncate pr-1">Sec {sec.section_number}: {sec.section_title}</span>
                                {sec.isEnriched && (
                                  <span title="AI Enriched">
                                    <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                                  </span>
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {actFilter && acts.filter(act => act.title.toLowerCase().includes(actFilter.toLowerCase())).length === 0 && (
                  <div className="py-4 text-center text-xs text-text-muted italic">No acts match &ldquo;{actFilter}&rdquo;</div>
                )}
              </div>
            )}
          </div>

          {/* Right Main Details Panel */}
          <div className="lg:col-span-8 space-y-6">
            {detailLoading ? (
              <div className="bg-white border border-border-color rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[400px] animate-pulse-gold">
                <Activity className="w-12 h-12 text-primary-accent animate-spin mb-4" />
                <h3 className="font-semibold text-foreground">Loading Legal Provision...</h3>
                <p className="text-xs text-text-muted mt-1 max-w-sm font-light">
                  Fetching statutory text and vector correlations. Please hold...
                </p>
              </div>
            ) : activeSection ? (
              <div className="space-y-6">
                
                {/* Section Overview Card */}
                <div className="bg-white border border-border-color rounded-xl p-6 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3 flex justify-between items-start gap-4">
                    <div>
                      <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-full">
                        {activeSection.act_title}
                      </span>
                      <h2 className="text-xl font-semibold text-slate-800 mt-2">
                        Section {activeSection.section_number}: {activeSection.section_title}
                      </h2>
                    </div>
                    {activeSection.isEnriched && (
                      <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                        <CheckCircle className="w-3.5 h-3.5" />
                        AI Enriched
                      </span>
                    )}
                  </div>

                  {/* Original Text Block */}
                  <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-lg">
                    <h4 className="text-[10px] text-text-muted font-bold uppercase tracking-wider mb-2 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      Original Statutory Text
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">
                      {activeSection.original_text || (
                        <span className="italic text-text-muted">No statutory text available for this section.</span>
                      )}
                    </p>
                  </div>

                  {/* Explanation Block */}
                  <div className="space-y-2 pt-2">
                    <h4 className="text-xs text-primary-accent font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-500" />
                      Simplified AI Explanation
                    </h4>
                    <div className="text-sm text-slate-700 leading-relaxed font-light">
                      {activeSection.explanation ? (
                        highlightTerms(activeSection.explanation, activeSection.importantTerms || [])
                      ) : singleEnriching ? (
                        <div className="py-6 px-4 bg-slate-50 border border-slate-100 rounded-lg flex flex-col items-center justify-center gap-3 w-full">
                          <Activity className="w-6 h-6 text-indigo-500 animate-spin" />
                          <span className="text-text-muted text-xs italic text-center animate-pulse">
                            Generating AI enrichment on demand. Please hold...
                          </span>
                        </div>
                      ) : (
                        <div className="py-4 px-4 bg-slate-50 border border-slate-100 rounded-lg flex flex-col items-center gap-3 w-full">
                          <span className="text-text-muted text-xs italic text-center">
                            This section has not been processed through the AI enrichment pipeline yet.
                          </span>
                          <button
                            onClick={() => handleSingleEnrich(activeSection.section_id)}
                            disabled={singleEnriching}
                            className="btn-gold-gradient px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Enrich this Section with AI
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {activeSection.isEnriched && activeSection.explanation && (
                  <>
                    {/* Key Takeaways Cards */}
                    {activeSection.keyTakeaways && activeSection.keyTakeaways.length > 0 && (
                      <div className="bg-white border border-border-color rounded-xl p-6 shadow-sm space-y-3">
                        <h4 className="text-xs text-primary-accent font-bold uppercase tracking-wider">
                          Key Takeaways
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {activeSection.keyTakeaways.map((takeaway, idx) => (
                            <div key={idx} className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-start gap-2.5 hover:border-slate-200 transition-all">
                              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <p className="text-xs text-slate-700 leading-relaxed font-light">
                                {takeaway}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Scenarios / Business Impact split */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Day-to-Day Example */}
                      <div className="bg-white border border-border-color rounded-xl p-6 shadow-sm space-y-3">
                        <h4 className="text-xs text-indigo-600 font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4 text-indigo-500" />
                          Day-to-Day Illustration
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-light bg-indigo-50/40 p-4 rounded-lg border border-indigo-100/50">
                          {activeSection.example || "No daily life example is available for this section."}
                        </p>
                      </div>

                      {/* Business Compliance Impact */}
                      <div className="bg-white border border-border-color rounded-xl p-6 shadow-sm space-y-3">
                        <h4 className="text-xs text-primary-accent font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <Briefcase className="w-4 h-4 text-slate-600" />
                          Business Compliance Impact
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-light bg-slate-50 p-4 rounded-lg border border-slate-100">
                          {activeSection.businessImpact || "No direct business impact details are available for this section."}
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* Related Sections Block (Vector Similarity results) */}
                <div className="bg-white border border-border-color rounded-xl p-6 shadow-sm space-y-4">
                  <h4 className="text-xs text-text-muted font-bold uppercase tracking-wider">
                    Related Provisions (Vector Similarity Match)
                  </h4>
                  {relatedSections.length === 0 ? (
                    <p className="text-xs text-text-muted italic">No closely related provisions found in vector space.</p>
                  ) : (
                    <div className="space-y-2">
                      {relatedSections.map((rel) => (
                        <button
                          key={rel.section_id}
                          onClick={() => selectSection(rel.section_id)}
                          className="w-full text-left p-3.5 bg-slate-50 border border-slate-100 hover:border-indigo-200 rounded-lg flex items-center justify-between group transition-all cursor-pointer"
                        >
                          <div className="pr-4">
                            <span className="text-[10px] text-indigo-600 font-semibold block uppercase tracking-wider">
                              {rel.act_title}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 mt-1 block">
                              Section {rel.section_number}: {rel.section_title}
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-bold">
                              Score: {rel.score.toFixed(2)}
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all inline-block ml-1.5" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="bg-white border border-border-color rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[400px] shadow-sm">
                <BookOpen className="w-16 h-16 text-slate-300 mb-4" />
                <h3 className="font-semibold text-slate-800 text-lg">No Section Selected</h3>
                <p className="text-xs text-text-muted mt-2 max-w-sm font-light leading-relaxed">
                  Browse the Statutory Acts Registry in the sidebar and choose a section to read details, or enter a search query above.
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {viewMode === "search" && (
        <div className="mt-6 space-y-6">
          <div className="bg-white border border-border-color p-4 rounded-xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
              Semantic Search Results for: &ldquo;{searchQuery}&rdquo;
            </h3>
          </div>

          {searchLoading ? (
            <div className="bg-white border border-border-color rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[300px] animate-pulse-gold">
              <Activity className="w-10 h-10 text-primary-accent animate-spin mb-4" />
              <h3 className="font-semibold text-slate-800">Vector Search in Progress...</h3>
              <p className="text-xs text-text-muted mt-1 font-light">
                Embedding query and searching nearest neighbors in Qdrant.
              </p>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="bg-white border border-border-color rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
              <AlertCircle className="w-12 h-12 text-slate-300 mb-4" />
              <h3 className="font-semibold text-slate-800">No matching sections found</h3>
              <p className="text-xs text-text-muted mt-1 font-light max-w-sm leading-relaxed">
                We couldn&apos;t find any sections matching that query. Make sure the database is seeded and indexed in Qdrant.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {searchResults.map((result) => (
                <button
                  key={result.section_id}
                  onClick={() => {
                    setViewMode("browse");
                    selectAct(result.act_id);
                    selectSection(result.section_id);
                  }}
                  className="w-full text-left bg-white border border-border-color hover:border-indigo-300 hover:shadow-md rounded-xl p-5 shadow-sm transition-all flex flex-col md:flex-row md:items-start md:justify-between gap-4 cursor-pointer group"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded">
                        {result.act_title}
                      </span>
                      <span className="text-[10px] text-slate-600 font-semibold bg-slate-100 px-2 py-0.5 rounded">
                        Section {result.section_number}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-800 group-hover:text-indigo-700 transition-colors">
                      {result.section_title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 font-light">
                      {result.explanation || result.original_text || "No summary details are available yet."}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-3 shrink-0">
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full font-bold">
                      Match Score: {result.score ? result.score.toFixed(2) : "0.00"}
                    </span>
                    <span className="px-4 py-1.5 bg-primary-accent group-hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-all flex items-center gap-1">
                      Read Section <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {viewMode === "compare" && (
        <div className="mt-6 space-y-6">
          {/* Comparison setup selectors */}
          <div className="bg-white border border-border-color p-6 rounded-xl shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Sliders className="w-5 h-5 text-primary-accent" />
              Side-by-Side Section Comparison
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Selector */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Column A (Left Side)</h4>
                <div className="space-y-2">
                  <select
                    value={leftActId}
                    onChange={(e) => setLeftActId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded p-2 text-xs outline-none text-slate-800 cursor-pointer"
                  >
                    <option value="">-- Select Act --</option>
                    {acts.map(a => <option key={a.act_id} value={a.act_id}>{a.title}</option>)}
                  </select>
                  <select
                    value={leftSectionId}
                    onChange={(e) => setLeftSectionId(e.target.value)}
                    disabled={!leftActId}
                    className="w-full bg-white border border-slate-200 rounded p-2 text-xs outline-none text-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <option value="">-- Select Section --</option>
                    {leftSections.map(s => <option key={s.section_id} value={s.section_id}>Sec {s.section_number}: {s.section_title}</option>)}
                  </select>
                </div>
              </div>

              {/* Right Selector */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Column B (Right Side)</h4>
                <div className="space-y-2">
                  <select
                    value={rightActId}
                    onChange={(e) => setRightActId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded p-2 text-xs outline-none text-slate-800 cursor-pointer"
                  >
                    <option value="">-- Select Act --</option>
                    {acts.map(a => <option key={a.act_id} value={a.act_id}>{a.title}</option>)}
                  </select>
                  <select
                    value={rightSectionId}
                    onChange={(e) => setRightSectionId(e.target.value)}
                    disabled={!rightActId}
                    className="w-full bg-white border border-slate-200 rounded p-2 text-xs outline-none text-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <option value="">-- Select Section --</option>
                    {rightSections.map(s => <option key={s.section_id} value={s.section_id}>Sec {s.section_number}: {s.section_title}</option>)}
                  </select>
                </div>
              </div>

            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleCompare}
                disabled={comparing || !leftSectionId || !rightSectionId}
                className="btn-gold-gradient px-6 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {comparing ? <Activity className="w-3.5 h-3.5 animate-spin" /> : <Sliders className="w-3.5 h-3.5" />}
                Compare Provisions
              </button>
            </div>
            {compareError && <p className="text-xs text-red-500 font-medium">{compareError}</p>}
          </div>

          {/* Side-by-side Comparative Table */}
          {compareLeft && compareRight && (
            <div className="bg-white border border-border-color rounded-xl overflow-hidden shadow-sm">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-border-color">
                    <th className="p-4 text-xs font-bold text-slate-600 uppercase tracking-wider w-1/5">Comparison Field</th>
                    <th className="p-4 text-xs font-bold text-slate-800 w-2/5 border-l border-border-color">
                      <span className="text-[10px] text-indigo-600 block uppercase font-bold tracking-wide">{compareLeft.act_title}</span>
                      <span className="text-sm block mt-1">Section {compareLeft.section_number}: {compareLeft.section_title}</span>
                    </th>
                    <th className="p-4 text-xs font-bold text-slate-800 w-2/5 border-l border-border-color">
                      <span className="text-[10px] text-indigo-600 block uppercase font-bold tracking-wide">{compareRight.act_title}</span>
                      <span className="text-sm block mt-1">Section {compareRight.section_number}: {compareRight.section_title}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-color text-xs leading-relaxed">
                  
                  {/* Statutory Text Row */}
                  <tr>
                    <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Original Legal Text</td>
                    <td className="p-4 text-slate-600 font-mono whitespace-pre-wrap align-top border-l border-border-color bg-slate-50/20">
                      {compareLeft.original_text || <span className="italic text-text-muted">No statutory text.</span>}
                    </td>
                    <td className="p-4 text-slate-600 font-mono whitespace-pre-wrap align-top border-l border-border-color bg-slate-50/20">
                      {compareRight.original_text || <span className="italic text-text-muted">No statutory text.</span>}
                    </td>
                  </tr>

                  {/* AI Explanation Row */}
                  <tr>
                    <td className="p-4 font-bold text-slate-700 bg-slate-50/50">AI Simplified Explanation</td>
                    <td className="p-4 text-slate-700 align-top border-l border-border-color">
                      {compareLeft.explanation ? (
                        highlightTerms(compareLeft.explanation, compareLeft.importantTerms || [])
                      ) : comparing ? (
                        <span className="italic text-text-muted animate-pulse flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 animate-spin text-indigo-500" /> Generating on demand...</span>
                      ) : (
                        <span className="italic text-text-muted">No explanation generated yet. Run enrichment in DB Admin.</span>
                      )}
                    </td>
                    <td className="p-4 text-slate-700 align-top border-l border-border-color">
                      {compareRight.explanation ? (
                        highlightTerms(compareRight.explanation, compareRight.importantTerms || [])
                      ) : comparing ? (
                        <span className="italic text-text-muted animate-pulse flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 animate-spin text-indigo-500" /> Generating on demand...</span>
                      ) : (
                        <span className="italic text-text-muted">No explanation generated yet. Run enrichment in DB Admin.</span>
                      )}
                    </td>
                  </tr>

                  {/* Daily Example Row */}
                  <tr>
                    <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Daily Life Illustration</td>
                    <td className="p-4 text-slate-600 align-top border-l border-border-color bg-indigo-50/10">
                      {compareLeft.example || (comparing ? <span className="italic text-text-muted animate-pulse">Generating...</span> : <span className="italic text-text-muted">No example generated.</span>)}
                    </td>
                    <td className="p-4 text-slate-600 align-top border-l border-border-color bg-indigo-50/10">
                      {compareRight.example || (comparing ? <span className="italic text-text-muted animate-pulse">Generating...</span> : <span className="italic text-text-muted">No example generated.</span>)}
                    </td>
                  </tr>

                  {/* Business Impact Row */}
                  <tr>
                    <td className="p-4 font-bold text-slate-700 bg-slate-50/50">Business Compliance Impact</td>
                    <td className="p-4 text-slate-600 align-top border-l border-border-color">
                      {compareLeft.businessImpact || (comparing ? <span className="italic text-text-muted animate-pulse">Generating...</span> : <span className="italic text-text-muted">No business impact details generated.</span>)}
                    </td>
                    <td className="p-4 text-slate-600 align-top border-l border-border-color">
                      {compareRight.businessImpact || (comparing ? <span className="italic text-text-muted animate-pulse">Generating...</span> : <span className="italic text-text-muted">No business impact details generated.</span>)}
                    </td>
                  </tr>

                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {viewMode === "admin" && (
        <div className="mt-6 space-y-6">
          
          {/* Seeding & Status dashboard card */}
          <div className="bg-white border border-border-color p-6 rounded-xl shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Database className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-800">Database Sync & Status Control</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg">
                <h5 className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Total Acts Seeded</h5>
                <p className="text-2xl font-bold text-primary-accent mt-2">{acts.length}</p>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg">
                <h5 className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Total Sections Seeded</h5>
                <p className="text-2xl font-bold text-primary-accent mt-2">{enrichStats.totalCount}</p>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg">
                <h5 className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Enriched by AI Pipeline</h5>
                <div className="mt-2 flex items-baseline justify-center gap-1.5">
                  <span className="text-2xl font-bold text-emerald-600">{enrichStats.enrichedCount}</span>
                  <span className="text-xs text-text-muted">/ {enrichStats.totalCount}</span>
                </div>
              </div>
            </div>

            {/* Sync Seeding Status Info */}
            <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-lg space-y-2">
              <h4 className="text-xs font-bold text-indigo-800 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-indigo-600" />
                Current Background Seeding Status
              </h4>
              <p className="text-xs text-indigo-700 leading-relaxed font-light">
                <strong>Status</strong>: {syncStatus.status.toUpperCase()} | <strong>Progress</strong>: {syncStatus.progress} / {syncStatus.total} | <strong>Message</strong>: {syncStatus.message}
              </p>
              
              {/* Seed Progress Bar */}
              {syncStatus.total > 0 && (syncStatus.status === "seeding_acts" || syncStatus.status === "seeding_sections") && (
                <div className="w-full bg-indigo-100 h-2.5 rounded-full overflow-hidden mt-2 border border-indigo-200">
                  <div
                    className="bg-indigo-600 h-full transition-all duration-300"
                    style={{ width: `${(syncStatus.progress / syncStatus.total) * 100}%` }}
                  ></div>
                </div>
              )}
            </div>

            {/* Sync buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleSeedActs}
                disabled={syncLoading || syncStatus.status === "seeding_acts" || syncStatus.status === "seeding_sections"}
                className="px-4 py-2 bg-slate-100 border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Seed Acts (all_acts.json)
              </button>
              <button
                onClick={handleSeedSections}
                disabled={syncLoading || syncStatus.status === "seeding_acts" || syncStatus.status === "seeding_sections"}
                className="px-4 py-2 bg-slate-100 border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Seed Sections (all_sections.json)
              </button>
              <button
                onClick={handleResetPipeline}
                disabled={syncLoading || enriching}
                className="px-4 py-2 bg-red-50 border border-red-200 hover:border-red-400 text-red-700 hover:text-red-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset AI Pipeline & Clear Enrichments
              </button>
            </div>
            {adminError && <p className="text-xs text-red-500 font-medium">{adminError}</p>}
          </div>

          {/* AI Enrichment Runner Card */}
          <div className="bg-white border border-border-color p-6 rounded-xl shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-800">AI Enrichment & Embedding Pipeline</h3>
              </div>
              {enriching && (
                <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold animate-pulse flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  Running
                </span>
              )}
            </div>

            <p className="text-xs text-text-muted leading-relaxed font-light">
              This pipeline reads unenriched sections sequentially in small batches. It generates the simplified explanation, takeaways, example, and business impact via Qwen3 8B, saves it in Firestore, embeds the contents via BGE-M3 (1024 dimensions), and uploads the index vector to the Qdrant database.
            </p>

            <div className="space-y-3 bg-slate-50 p-4 border border-slate-100 rounded-lg">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Enrichment Progress</span>
                <span className="font-bold text-indigo-600">
                  {enrichStats.totalCount > 0
                    ? `${((enrichStats.enrichedCount / enrichStats.totalCount) * 100).toFixed(1)}%`
                    : "0%"}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden border border-slate-300">
                <div
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{
                    width: enrichStats.totalCount > 0
                      ? `${(enrichStats.enrichedCount / enrichStats.totalCount) * 100}%`
                      : "0%"
                  }}
                ></div>
              </div>

              <div className="flex justify-between text-[10px] text-text-muted">
                <span>Enriched: {enrichStats.enrichedCount}</span>
                <span>Remaining: {enrichStats.remainingCount} / {enrichStats.totalCount}</span>
              </div>
            </div>

            {/* Pipeline Controls */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">Batch Size:</span>
                <select
                  value={enrichBatchSize}
                  onChange={(e) => setEnrichBatchSize(parseInt(e.target.value, 10))}
                  disabled={enriching}
                  className="bg-white border border-slate-200 rounded p-1.5 text-xs outline-none text-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <option value="1">1 (Safest)</option>
                  <option value="5">5</option>
                  <option value="10">10 (Faster)</option>
                  <option value="20">20</option>
                  <option value="50">50 (Max)</option>
                </select>
              </div>

              <div className="flex gap-2">
                {!enriching ? (
                  <button
                    onClick={startEnrichmentLoop}
                    disabled={enrichStats.remainingCount === 0 || syncStatus.status === "seeding_sections" || syncStatus.status === "seeding_acts"}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start AI Enrichment
                  </button>
                ) : (
                  <button
                    onClick={stopEnrichmentLoop}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Pause Enrichment
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>
      )}
    </DashboardShell>
  );
}
