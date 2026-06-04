"use client";

import React, { useState } from "react";
import {
  Search,
  BookOpen,
  Activity,
  CheckCircle,
  HelpCircle,
  FolderOpen,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

const PRESETS = [
  "DPDP Act 2023 Consent requirements",
  "Section 27 Indian Contract Act (Restraint of Trade)",
  "Section 300 Indian Penal Code (Murder definition)",
  "Section 43A Information Technology Act (Data Liability)",
];

export default function KnowledgeHub() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/knowledge-hub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to search knowledge hub");
      }

      setResult(data.data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6">
        <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
          Indian Law Knowledge Hub
        </h1>
        <p className="text-text-muted text-sm mt-1 font-light">
          Search, clarify, and read simplified section-by-section AI explanations of Indian Acts, Rules, Amendments, and Regulations.
        </p>
      </div>

      <div className="space-y-6">
        {/* Search Panel */}
        <div className="glass-card p-6 rounded-xl space-y-4">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <div className="flex-1 flex items-center bg-card-bg border border-border-color focus-within:border-accent-gold rounded-lg px-3 py-2 transition-colors">
              <Search className="w-5 h-5 text-text-muted mr-2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setError("");
                }}
                placeholder="Search Acts or sections (e.g. Consent under DPDP, Section 27 Contract Act, IPC Section 300)..."
                className="bg-transparent text-sm w-full outline-none text-foreground placeholder:text-text-muted"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="btn-gold-gradient px-6 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50 shrink-0"
            >
              {loading ? <Activity className="w-4 h-4 animate-spin" /> : "Query Hub"}
            </button>
          </form>

          {/* Quick presets */}
          <div className="space-y-1.5">
            <p className="text-[10px] text-text-muted uppercase font-semibold tracking-wider">Suggested Queries</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setQuery(preset);
                    handleSearch(preset);
                  }}
                  className="text-xs px-3 py-1 rounded-full bg-card-bg border border-border-color hover:border-accent-gold/40 text-text-muted hover:text-foreground transition-all"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-red-400 font-medium">{error}</p>}
        </div>

        {/* Results Block */}
        {!result && !loading && (
          <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
            <BookOpen className="w-12 h-12 text-accent-gold/40" />
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">Statutory Indices</h3>
              <p className="text-xs text-text-muted max-w-sm font-light">
                Submit an act search query or choose one of the suggested presets to view section-by-section translations.
              </p>
            </div>
          </div>
        )}

        {loading && (
          <div className="glass-card p-12 rounded-xl text-center space-y-6 flex flex-col items-center justify-center min-h-[300px] animate-pulse-gold">
            <Activity className="w-12 h-12 text-accent-gold animate-spin" />
            <div className="space-y-2">
              <h3 className="font-semibold text-foreground">Querying Knowledge Base...</h3>
              <p className="text-xs text-text-muted max-w-sm font-light">
                Searching India Code registry archives and compiling legal breakdowns and scenarios. Please wait.
              </p>
            </div>
          </div>
        )}

        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Main details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Header Title */}
              <div className="glass-card p-6 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-color pb-3">
                  <div className="space-y-0.5">
                    <span className="text-xs text-accent-gold font-semibold uppercase tracking-wider">
                      {result.actName}
                    </span>
                    <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                      {result.sectionCode}: {result.title}
                    </h2>
                  </div>
                  <FolderOpen className="w-5 h-5 text-text-muted" />
                </div>
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider">
                    Simplified AI Explanation
                  </h4>
                  <p className="text-sm text-foreground/95 leading-relaxed font-light">
                    {result.simplifiedExplanation}
                  </p>
                </div>
              </div>

              {/* Provisions Checklist */}
              <div className="glass-card p-6 rounded-xl space-y-3">
                <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider">
                  Key Legal Provisions
                </h4>
                <div className="space-y-3">
                  {result.keyProvisions?.map((prov: string, i: number) => (
                    <div
                      key={i}
                      className="p-3 bg-card-bg/50 border border-border-color rounded-lg flex items-start gap-3"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <p className="text-xs text-foreground/90 font-light leading-relaxed">
                        {prov}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right side Examples/Use cases */}
            <div className="lg:col-span-1 space-y-6">
              {/* Scenarios / Examples */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider text-accent-gold">
                  Day-to-Day Examples
                </h4>
                <div className="space-y-4">
                  {result.examples?.map((ex: string, i: number) => (
                    <div key={i} className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                        <HelpCircle className="w-4 h-4 text-accent-gold" />
                        Illustration {i + 1}
                      </div>
                      <p className="text-xs text-text-muted font-light leading-relaxed bg-card-bg/40 p-3 rounded-lg border border-border-color">
                        {ex}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Corporate Use cases */}
              <div className="glass-card p-6 rounded-xl space-y-3">
                <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider text-accent-gold">
                  Business & Court Applications
                </h4>
                <ul className="space-y-2">
                  {result.realWorldUseCases?.map((use: string, i: number) => (
                    <li key={i} className="flex gap-2.5 text-xs text-text-muted font-light leading-relaxed">
                      <span className="text-accent-gold select-none">•</span>
                      <span>{use}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
