"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  Sparkles,
  AlertCircle,
  Database,
  Play,
  Pause,
  ChevronLeft
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

export default function CaseLawAdmin() {
  const [syncStatus, setSyncStatus] = useState<any>({
    enrichment: { status: "idle", progress: 0, total: 0, message: "Enrichment pipeline is idle.", remaining: 0 }
  });
  const [syncLoading, setSyncLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchSyncStatus = async () => {
    try {
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_status" })
      });
      const data = await res.json();
      if (data.success) {
        setSyncStatus({
          enrichment: data.enrichment
        });
      }
    } catch (e) {
      console.error("Failed to load sync status:", e);
    }
  };

  useEffect(() => {
    fetchSyncStatus();
  }, []);

  // Poll sync status when pipeline is running
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const isEnrichingRunning = syncStatus.enrichment?.status === "running";

    if (isEnrichingRunning) {
      interval = setInterval(() => {
        fetchSyncStatus();
      }, 3000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [syncStatus.enrichment?.status]);

  const handleStartSync = async () => {
    setSyncLoading(true);
    setError("");
    try {
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_start" })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSyncStatus();
      } else {
        throw new Error(data.error || "Failed to start AI sync pipeline");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred starting sync pipeline.");
    } finally {
      setSyncLoading(false);
    }
  };

  const handleStopSync = async () => {
    setSyncLoading(true);
    setError("");
    try {
      const res = await fetch("/api/case-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_stop" })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSyncStatus();
      } else {
        throw new Error(data.error || "Failed to stop AI sync pipeline");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred stopping sync pipeline.");
    } finally {
      setSyncLoading(false);
    }
  };

  const getFriendlyStatus = (status: string) => {
    switch (status) {
      case "running":
        return "Active";
      case "stopped":
        return "Stopped";
      case "idle":
        return "Idle";
      case "completed":
        return "Completed";
      case "failed":
        return "Failed";
      default:
        return status ? status.charAt(0).toUpperCase() + status.slice(1) : "Idle";
    }
  };

  return (
    <DashboardShell>
      {/* Header section with back button */}
      <div className="border-b border-border-color pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="mb-2">
            <Link
              href="/case-law"
              className="text-xs font-semibold text-accent-gold flex items-center gap-1 hover:underline"
            >
              <ChevronLeft className="w-4 h-4" /> Back to Case Search
            </Link>
          </div>
          <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
            Case Law Database Admin
          </h1>
          <p className="text-text-muted text-sm mt-1 font-light">
            Monitor and manage the background AI enrichment and vector database syncing pipeline.
          </p>
        </div>
      </div>

      <div className="space-y-6 max-w-4xl">
        {/* Statistics Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
          <div className="glass-card p-5 rounded-xl border border-border-color">
            <h5 className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Total Judgments</h5>
            <p className="text-2xl font-bold text-foreground mt-1">
              {syncStatus.enrichment?.total || 6944}
            </p>
          </div>
          <div className="glass-card p-5 rounded-xl border border-border-color">
            <h5 className="text-[10px] text-text-muted uppercase font-bold tracking-wider">AI Enriched Cases</h5>
            <p className="text-2xl font-bold text-emerald-400 mt-1">
              {syncStatus.enrichment?.progress || 0}
            </p>
          </div>
          <div className="glass-card p-5 rounded-xl border border-border-color">
            <h5 className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Remaining / Unenriched</h5>
            <p className="text-2xl font-bold text-accent-gold mt-1">
              {syncStatus.enrichment?.remaining || 0}
            </p>
          </div>
        </div>

        {/* AI Enrichment & Embedding Pipeline Card */}
        <div className="glass-card p-6 rounded-xl border border-accent-gold/20 bg-gradient-to-br from-card-bg to-accent-gold/5 space-y-6">
          <div className="flex items-center justify-between border-b border-border-color/50 pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent-gold" />
              <h3 className="text-base font-bold text-gold-gradient">
                AI Enrichment & Embedding Pipeline
              </h3>
            </div>
            <span className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full ${syncStatus.enrichment?.status === "running"
                ? "bg-emerald-950/40 text-emerald-400 border border-emerald-800/30 animate-pulse"
                : syncStatus.enrichment?.status === "completed"
                  ? "bg-blue-950/40 text-blue-400 border border-blue-800/30"
                  : "bg-card-bg text-text-muted border border-border-color"
              }`}>
              {getFriendlyStatus(syncStatus.enrichment?.status)}
            </span>
          </div>

          <p className="text-xs text-text-muted leading-relaxed font-light">
            This background pipeline processes unenriched case laws using the Gemini/Qwen tier-switching architecture to verify metadata, formulate ratio decidendi precedents, and parse key legal principles. Changes are indexed automatically into the Qdrant vector database via a file watcher.
          </p>

          {/* Progress Section */}
          <div className="p-4 bg-card-bg/40 border border-border-color rounded-lg space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-text-muted">Enrichment Progress</span>
              <span className="font-bold text-accent-gold">
                {syncStatus.enrichment?.total > 0
                  ? `${((syncStatus.enrichment.progress / syncStatus.enrichment.total) * 100).toFixed(1)}%`
                  : "0.0%"}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-card-bg h-2 rounded-full overflow-hidden border border-border-color relative">
              <div
                className="h-full transition-all duration-500 rounded-full"
                style={{
                  width: syncStatus.enrichment?.total > 0
                    ? `${(syncStatus.enrichment.progress / syncStatus.enrichment.total) * 100}%`
                    : "0%",
                  background: 'linear-gradient(90deg, #b8860b 0%, #ffd700 50%, #b8860b 100%)',
                  boxShadow: '0 0 10px rgba(255, 215, 0, 0.5)'
                }}
              ></div>
            </div>

            <div className="flex justify-between text-[10px] text-text-muted">
              <span>Enriched: {syncStatus.enrichment?.progress || 0}</span>
              <span>Remaining: {syncStatus.enrichment?.remaining || 0} / {syncStatus.enrichment?.total || 0}</span>
            </div>
          </div>

          {/* Status Message */}
          <div className="text-xs p-3 bg-card-bg/30 border border-border-color/50 rounded-lg">
            <span className="font-semibold text-foreground">Status Message:</span>{" "}
            <span className="text-text-muted font-light">
              {syncStatus.enrichment?.message || "Pipeline is idle."}
            </span>
          </div>

          {/* Pipeline controls - play/pause */}
          <div className="flex gap-3 pt-2">
            {syncStatus.enrichment?.status !== "running" ? (
              <button
                onClick={handleStartSync}
                disabled={syncLoading || syncStatus.enrichment?.remaining === 0}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5" /> Start AI Enrichment
              </button>
            ) : (
              <button
                onClick={handleStopSync}
                disabled={syncLoading}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-40"
              >
                <Pause className="w-3.5 h-3.5" /> Pause Enrichment
              </button>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-950/20 border border-red-800/40 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-xs text-red-400 font-medium">{error}</p>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
