"use client";

import React, { useState } from "react";
import {
  FileText,
  Upload,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Activity,
  ShieldCheck,
  RefreshCw,
  Award,
  Scale,
  Compass,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";
import { ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function DocumentAnalyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError("");
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a document file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setProgressMessage("Uploading document...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/analyzer", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        let errMsg = "Failed to analyze document";
        try {
          const errData = await res.json();
          errMsg = errData.error || errMsg;
        } catch (e) {
          try {
            errMsg = await res.text();
          } catch (t) {}
        }
        throw new Error(errMsg);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");

        // Keep the last partial line in the buffer
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          try {
            const parsed = JSON.parse(trimmed);
            if (parsed.status === "progress") {
              setProgressMessage(parsed.message || "");
            } else if (parsed.status === "complete") {
              setResult(parsed.data);
            } else if (parsed.status === "error") {
              throw new Error(parsed.message || "Failed to analyze document");
            }
          } catch (jsonErr: any) {
            console.error("Failed to parse stream line:", trimmed, jsonErr);
            // If it's a custom error thrown above, rethrow it
            if (jsonErr.message && !jsonErr.message.startsWith("Unexpected token") && !jsonErr.message.startsWith("JSON.parse")) {
              throw jsonErr;
            }
          }
        }
      }

      // Parse any remaining buffer
      if (buffer.trim()) {
        try {
          const parsed = JSON.parse(buffer.trim());
          if (parsed.status === "complete") {
            setResult(parsed.data);
          } else if (parsed.status === "error") {
            throw new Error(parsed.message || "Failed to analyze document");
          }
        } catch (e) {}
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const getThreatColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case "high":
        return "text-red-400 bg-red-400/10 border-red-400/20";
      case "medium":
        return "text-amber-400 bg-amber-400/10 border-amber-400/20";
      default:
        return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
    }
  };

  const getLegalItemTypeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case "act":
        return "text-purple-400 bg-purple-400/10 border-purple-400/20";
      case "ip":
        return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      default:
        return "text-teal-400 bg-teal-400/10 border-teal-400/20";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "found":
        return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
      default:
        return "text-amber-400 bg-amber-400/10 border-amber-400/20";
    }
  };

  const getGaugeData = (score: number) => {
    const color = score > 60 ? "#ef4444" : score > 30 ? "#f59e0b" : "#10b981";
    return [
      { value: score, color: color },
      { value: Math.max(0, 100 - score), color: "#1e293b" },
    ];
  };

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6">
        <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
          AI Document Risk & Compliance Analyzer
        </h1>
        <p className="text-text-muted text-sm mt-1 font-light">
          Upload contracts, leases, or NDAs to receive a complete legal audit: summaries, risk scores, threat clause identification, and governing statutes checks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 rounded-xl space-y-4">
            <h3 className="font-semibold text-foreground">Upload Document</h3>
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="border-2 border-dashed border-border-color hover:border-accent-gold/40 rounded-xl p-8 text-center cursor-pointer transition-colors relative">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload className="w-10 h-10 text-text-muted mx-auto mb-3" />
                <p className="text-sm font-medium text-foreground">
                  {file ? file.name : "Drag & drop PDF / Word file"}
                </p>
                <p className="text-xs text-text-muted mt-1 font-light">
                  Max size 10MB (PDF, DOCX, TXT)
                </p>
              </div>

              {error && <p className="text-xs text-red-400 font-medium">{error}</p>}

              <button
                type="submit"
                disabled={loading || !file}
                className="w-full btn-gold-gradient py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    Auditing document...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Analyze & Risk Audit
                  </>
                )}
              </button>
            </form>
          </div>

          {result && (
            <div className="glass-card p-6 rounded-xl space-y-6">
              <h4 className="font-semibold text-foreground border-b border-border-color pb-3">Audit Summary</h4>
              
              {/* Risk Gauge */}
              <div className="flex flex-col items-center space-y-3">
                <div className="w-32 h-32 relative flex items-center justify-center">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={getGaugeData(result.riskScore || 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={50}
                          startAngle={180}
                          endAngle={-180}
                          dataKey="value"
                        >
                          <Cell fill={result.riskScore > 60 ? "#ef4444" : result.riskScore > 30 ? "#f59e0b" : "#10b981"} />
                          <Cell fill="#1e293b" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="w-full h-full bg-card-bg/20 rounded animate-pulse" />
                  )}
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-foreground">{result.riskScore || 0}%</span>
                    <span className="text-[8px] text-text-muted uppercase font-semibold">Risk Index</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center p-2.5 rounded-lg bg-card-bg/60 border border-border-color">
                  <span className="text-text-muted font-light">Verdict Risk Level:</span>
                  <span className={`font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${getThreatColor(result.riskLevel)}`}>
                    {result.riskLevel}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2.5 rounded-lg bg-card-bg/60 border border-border-color">
                  <span className="text-text-muted font-light">Risky Clauses Flagged:</span>
                  <span className="font-semibold text-foreground">
                    {result.riskyClauses?.length || 0}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setFile(null);
                  setResult(null);
                }}
                className="w-full bg-card-bg border border-border-color hover:border-accent-gold/40 text-xs py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Analyze New File
              </button>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2 space-y-6">
          {!result && !loading && (
            <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[300px]">
              <FileText className="w-12 h-12 text-accent-gold/40" />
              <div className="space-y-1">
                <h3 className="font-semibold text-foreground">Awaiting Audit Execution</h3>
                <p className="text-xs text-text-muted max-w-sm font-light">
                  Select a legal contract on the left panel. Our AI will read, summarize, calculate threat parameters, and identify all relevant statutory Acts.
                </p>
              </div>
            </div>
          )}

          {loading && (
            <div className="glass-card p-12 rounded-xl text-center space-y-6 flex flex-col items-center justify-center min-h-[300px] animate-pulse-gold">
              <Activity className="w-12 h-12 text-accent-gold animate-spin" />
              <div className="space-y-2">
                <h3 className="font-semibold text-foreground">
                  {progressMessage || "Reviewing Document Structure..."}
                </h3>
                <p className="text-xs text-text-muted max-w-sm font-light">
                  Extracting text buffers, calculating liability ratios, evaluating restrictive agreements, and parsing Indian regulatory obligations.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              {/* Summary Block */}
              <div className="glass-card p-6 rounded-xl space-y-3">
                <h3 className="font-semibold text-foreground flex items-center gap-2 text-sm uppercase tracking-wider text-accent-gold">
                  <CheckCircle className="w-4 h-4 text-accent-gold" />
                  Plain-English Summary
                </h3>
                <p className="text-sm text-foreground/90 font-light leading-relaxed">
                  {result.summary || (typeof result.explanation === 'object' ? (result.explanation.plainExplanation || result.explanation.overview || JSON.stringify(result.explanation)) : result.explanation)}
                </p>
              </div>

              {/* Key Findings */}
              <div className="glass-card p-6 rounded-xl space-y-3">
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold">
                  Key Findings & Obligations
                </h3>
                <ul className="space-y-2.5">
                  {result.keyFindings?.map((finding: string, index: number) => (
                    <li key={index} className="flex gap-3 text-sm text-text-muted font-light leading-relaxed">
                      <span className="text-accent-gold select-none">•</span>
                      <span>{finding}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Risk Highlights */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-accent-gold" />
                  Risky Clauses & Alternative Suggestions
                </h3>
                <div className="space-y-4">
                  {result.riskyClauses?.map((clause: any, index: number) => (
                    <div
                      key={index}
                      className="p-4 rounded-lg bg-card-bg/40 border border-border-color/80 space-y-2"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-sm text-foreground">{clause.clauseName}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${getThreatColor(clause.threatLevel)}`}>
                          {clause.threatLevel} threat
                        </span>
                      </div>
                      <p className="text-xs text-text-muted font-light leading-relaxed">
                        <strong className="text-foreground font-medium">Flagged Risk:</strong> {clause.riskReason}
                      </p>
                      <p className="text-xs text-accent-gold font-light leading-relaxed">
                        <strong className="text-foreground font-medium">Safer Alternative Clause:</strong> {clause.alternative}
                      </p>
                    </div>
                  ))}
                  {(!result.riskyClauses || result.riskyClauses.length === 0) && (
                    <p className="text-xs text-text-muted font-light">No significant threat clauses detected.</p>
                  )}
                </div>
              </div>

              {/* IPs, Clauses, and Acts Found or Applicable */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold flex items-center gap-2">
                  <Scale className="w-4 h-4 text-accent-gold" />
                  Acts, Clauses, & Intellectual Property (IP) Audited
                </h3>
                <div className="space-y-3">
                  {result.detectedLegalItems?.map((item: any, index: number) => (
                    <div
                      key={index}
                      className="p-3.5 rounded-lg bg-card-bg/50 border border-border-color flex flex-col md:flex-row justify-between items-start md:items-center gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${getLegalItemTypeColor(item.type)}`}>
                            {item.type}
                          </span>
                          <h4 className="font-semibold text-sm text-foreground">{item.name}</h4>
                        </div>
                        <p className="text-xs text-text-muted font-light leading-relaxed pt-1">
                          {item.description}
                        </p>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded border uppercase tracking-wider shrink-0 ${getStatusColor(item.status)}`}>
                        {item.status === "found" ? "Found in Document" : "Applicable Statute"}
                      </span>
                    </div>
                  ))}
                  {(!result.detectedLegalItems || result.detectedLegalItems.length === 0) && (
                    <p className="text-xs text-text-muted font-light">No applicable legal acts or intellectual property indices registered.</p>
                  )}
                </div>
              </div>

              {/* Legal Jargon Explainer */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold">
                  Legalese Dictionary Translator
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.jargon?.map((item: any, index: number) => (
                    <div
                      key={index}
                      className="p-3.5 rounded-lg bg-card-bg/60 border border-border-color space-y-1.5 flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between">
                        <span className="font-semibold text-sm text-accent-gold">{item.term}</span>
                        <HelpCircle className="w-4 h-4 text-text-muted/60" />
                      </div>
                      <p className="text-xs text-foreground/90 font-light leading-relaxed">
                        {item.definition}
                      </p>
                      <p className="text-[10px] text-text-muted mt-1 italic font-light">
                        Context: {item.context}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
