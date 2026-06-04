"use client";

import React, { useState } from "react";
import {
  Search,
  Scale,
  Activity,
  Award,
  BookOpen,
  ArrowRight,
  GitCompare,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

const PRESETS = [
  "Kesavananda Bharati v. State of Kerala",
  "Maneka Gandhi v. Union of India",
  "Justice K.S. Puttaswamy v. Union of India",
  "Navtej Singh Johar v. Union of India",
];

export default function CaseLawSearch() {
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
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to search case law");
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
          Case Law & Precedent Search
        </h1>
        <p className="text-text-muted text-sm mt-1 font-light">
          Query landmark Supreme Court and High Court judgments, extract ratio-decidendi, and read simplified briefings.
        </p>
      </div>

      <div className="space-y-6">
        {/* Search Input bar */}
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
                placeholder="Search judgments by title or citation (e.g., Puttaswamy, Kesavananda Bharati, (2017) 10 SCC 1)..."
                className="bg-transparent text-sm w-full outline-none text-foreground placeholder:text-text-muted"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="btn-gold-gradient px-6 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50 shrink-0"
            >
              {loading ? <Activity className="w-4 h-4 animate-spin" /> : "Search Cases"}
            </button>
          </form>

          {/* Quick presets */}
          <div className="space-y-1.5">
            <p className="text-[10px] text-text-muted uppercase font-semibold tracking-wider">Landmark Precedents</p>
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

        {/* Results view */}
        {!result && !loading && (
          <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
            <Scale className="w-12 h-12 text-accent-gold/40" />
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">Court Judgment Index</h3>
              <p className="text-xs text-text-muted max-w-sm font-light">
                Submit a case name search query or select one of the landmark constitution benchmarks to extract ratios and briefs.
              </p>
            </div>
          </div>
        )}

        {loading && (
          <div className="glass-card p-12 rounded-xl text-center space-y-6 flex flex-col items-center justify-center min-h-[300px] animate-pulse-gold">
            <Activity className="w-12 h-12 text-accent-gold animate-spin" />
            <div className="space-y-2">
              <h3 className="font-semibold text-foreground">Parsing Judgments...</h3>
              <p className="text-xs text-text-muted max-w-sm font-light">
                Searching case index references, extracting holdings, and compiling similar precedent trees. Please wait.
              </p>
            </div>
          </div>
        )}

        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left side case detail */}
            <div className="lg:col-span-2 space-y-6">
              {/* Header details block */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-color pb-3.5">
                  <div className="space-y-1">
                    <span className="text-xs text-accent-gold font-semibold uppercase tracking-wider bg-accent-gold/10 px-2.5 py-0.5 rounded-full border border-accent-gold/20">
                      {result.court}
                    </span>
                    <h2 className="text-xl font-semibold text-foreground mt-1">
                      {result.caseTitle}
                    </h2>
                  </div>
                  <Award className="w-6 h-6 text-accent-gold" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 bg-card-bg/60 border border-border-color rounded-lg">
                    <p className="text-text-muted font-light">Citation</p>
                    <p className="font-semibold text-foreground mt-0.5">{result.citation}</p>
                  </div>
                  <div className="p-3 bg-card-bg/60 border border-border-color rounded-lg">
                    <p className="text-text-muted font-light">Bench Composition</p>
                    <p className="font-semibold text-foreground mt-0.5">{result.bench}</p>
                  </div>
                  <div className="p-3 bg-card-bg/60 border border-border-color rounded-lg">
                    <p className="text-text-muted font-light">Judgment Date</p>
                    <p className="font-semibold text-foreground mt-0.5">{result.judgmentDate}</p>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider">
                    AI-Generated Case Summary
                  </h4>
                  <p className="text-sm text-foreground/90 leading-relaxed font-light">
                    {result.summary}
                  </p>
                </div>
              </div>

              {/* Legal Principles / Ratios */}
              <div className="glass-card p-6 rounded-xl space-y-3">
                <h4 className="text-xs text-text-muted font-semibold uppercase tracking-wider text-accent-gold">
                  Established Legal Principles & Ratio Decidendi
                </h4>
                <div className="space-y-3">
                  {result.keyPrinciples?.map((princ: string, i: number) => (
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

            {/* Right side recommended cases */}
            <div className="lg:col-span-1 space-y-6">
              <div className="glass-card p-6 rounded-xl space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-gold">
                  <GitCompare className="w-4 h-4" />
                  Similar Judgments & Precedents
                </div>
                <div className="space-y-4">
                  {result.similarCases?.map((similar: any, i: number) => (
                    <div
                      key={i}
                      className="p-4 bg-card-bg/60 border border-border-color rounded-lg space-y-2"
                    >
                      <h5 className="font-semibold text-xs text-foreground flex items-center justify-between">
                        {similar.title}
                        <ArrowRight className="w-3.5 h-3.5 text-text-muted" />
                      </h5>
                      <p className="text-[11px] text-text-muted font-light leading-relaxed">
                        {similar.relationship}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
