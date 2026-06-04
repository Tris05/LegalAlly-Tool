"use client";

import React, { useState, useEffect } from "react";
import {
  Compass,
  FileCheck,
  CheckSquare,
  Square,
  AlertTriangle,
  ClipboardList,
  RefreshCw,
  Scale,
  Shield,
  ShoppingBag,
  Briefcase,
  Award,
  Landmark,
  Users,
  Home,
  Clock,
  BookOpen,
  Link2,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

const CATEGORIES = [
  "Criminal",
  "Civil",
  "Consumer",
  "Corporate",
  "IP",
  "Government",
  "Employment",
  "Property",
];

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  Criminal: Shield,
  Civil: Scale,
  Consumer: ShoppingBag,
  Corporate: Briefcase,
  IP: Award,
  Government: Landmark,
  Employment: Users,
  Property: Home,
};

export default function ProcedureNavigator() {
  const [procedures, setProcedures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Criminal");
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [checkedDocuments, setCheckedDocuments] = useState<{ [key: string]: boolean }>({});

  const fetchProcedures = async (forceSeed = false) => {
    setLoading(true);
    try {
      const url = `/api/procedures${forceSeed ? "?seed=true" : ""}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.success) {
        setProcedures(data.procedures);
        
        // Select first procedure in the active category if none selected
        const subs = data.procedures.filter((p: any) => p.category === activeCategory);
        if (subs.length > 0 && (!selectedSubId || !data.procedures.find((p: any) => p.id === selectedSubId && p.category === activeCategory))) {
          setSelectedSubId(subs[0].id);
        }
      }
    } catch (error) {
      console.error("Error loading procedures:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleForceSeed = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/procedures", { method: "POST" });
      if (res.ok) {
        await fetchProcedures();
      }
    } catch (err) {
      console.error("Manual seed trigger failed:", err);
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    fetchProcedures();
  }, []);

  // Update selected subcategory when changing categories
  useEffect(() => {
    if (procedures.length > 0) {
      const subs = procedures.filter((p) => p.category === activeCategory);
      if (subs.length > 0) {
        setSelectedSubId(subs[0].id);
      } else {
        setSelectedSubId(null);
      }
    }
  }, [activeCategory, procedures]);

  const toggleCheck = (itemKey: string) => {
    setCheckedDocuments((prev) => ({ ...prev, [itemKey]: !prev[itemKey] }));
  };

  const filteredSubs = procedures.filter((p) => p.category === activeCategory);
  const activeProc = procedures.find((p) => p.id === selectedSubId);

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
            Legal Procedure Navigator
          </h1>
          <p className="text-text-muted text-sm mt-1 font-light">
            Step-by-step flowcharts, timelines, and mandatory document checklists for civil, criminal, and administrative processes in India.
          </p>
        </div>
        <button
          onClick={handleForceSeed}
          disabled={seeding || loading}
          className="self-start md:self-auto px-4 py-2.5 border border-border-color hover:bg-card-bg/40 text-text-muted hover:text-foreground rounded-lg text-xs font-semibold flex items-center gap-2 transition active:scale-[0.98] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${seeding ? "animate-spin" : ""}`} />
          Reset & Seed Database
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex overflow-x-auto pb-2 gap-2 scrollbar-none border-b border-border-color/60">
        {CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat] || Compass;
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? "bg-accent-gold/10 border-accent-gold text-accent-gold"
                  : "bg-card-bg/30 border-border-color/50 text-text-muted hover:text-foreground hover:border-border-color"
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
              {cat}
            </button>
          );
        })}
      </div>

      {loading && procedures.length === 0 ? (
        <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[400px] animate-pulse-gold">
          <RefreshCw className="w-10 h-10 text-accent-gold animate-spin" />
          <p className="text-sm text-text-muted font-light">Loading procedures...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Subcategory Menu Column */}
          <div className="lg:col-span-1 space-y-4">
            <div className="glass-card p-4 rounded-xl space-y-3">
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                Select Procedure
              </h3>
              <div className="space-y-2.5">
                {filteredSubs.length === 0 ? (
                  <p className="text-xs text-text-muted italic">No procedures available in this category.</p>
                ) : (
                  filteredSubs.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedSubId(p.id)}
                      className={`w-full text-left p-3 rounded-lg border text-xs transition-all ${
                        selectedSubId === p.id
                          ? "bg-accent-gold/10 border-accent-gold text-foreground font-semibold"
                          : "bg-card-bg/20 border-border-color/40 text-text-muted hover:text-foreground"
                      }`}
                    >
                      {p.subCategory}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Procedure Detail Column */}
          <div className="lg:col-span-3">
            {activeProc ? (
              <div className="glass-card p-6 rounded-xl space-y-6 border border-border-color">
                {/* Header Information */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-color/60 pb-5">
                  <div>
                    <span className="text-[9px] font-semibold px-2 py-0.5 rounded border border-accent-gold/20 text-accent-gold bg-accent-gold/5 uppercase tracking-wider">
                      {activeProc.category}
                    </span>
                    <h2 className="text-2xl font-playfair font-bold text-foreground mt-2">
                      {activeProc.subCategory}
                    </h2>
                    <p className="text-xs text-text-muted mt-1.5 font-light leading-relaxed">
                      Authority: <strong className="text-foreground font-medium">{activeProc.authority}</strong>
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    {activeProc.filingUrl && (
                      <a
                        href={activeProc.filingUrl.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-amber-500/10 active:scale-[0.97] transition-all"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        {activeProc.filingUrl.label}
                      </a>
                    )}
                    {activeProc.trackingUrl && activeProc.trackingUrl.url !== "None." && (
                      <a
                        href={activeProc.trackingUrl.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 border border-border-color hover:bg-card-bg/40 text-foreground rounded-lg text-xs font-semibold flex items-center gap-1.5 transition active:scale-[0.97]"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        {activeProc.trackingUrl.label}
                      </a>
                    )}
                  </div>
                </div>

                {/* Steps and Documents sections */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                  {/* Left: Steps timeline */}
                  <div className="md:col-span-3 space-y-4">
                    <h3 className="text-xs font-semibold text-accent-gold uppercase tracking-wider border-l-2 border-accent-gold pl-2.5">
                      Filing Steps / Process Flow
                    </h3>
                    <div className="relative border-l border-border-color/80 ml-3.5 space-y-6 pt-2">
                      {activeProc.steps.map((step: string, idx: number) => (
                        <div key={idx} className="relative pl-6">
                          <span className="absolute left-[-11px] top-0.5 w-5 h-5 rounded-full bg-card-bg border border-accent-gold/50 flex items-center justify-center text-[10px] text-accent-gold font-semibold shadow-glow">
                            {idx + 1}
                          </span>
                          <p className="text-xs text-foreground font-light leading-relaxed">
                            {step}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Documents checklist & reference cards */}
                  <div className="md:col-span-2 space-y-6">
                    {/* Checklist */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold text-accent-gold uppercase tracking-wider flex items-center gap-1.5 border-l-2 border-accent-gold pl-2.5">
                        Documents Checklist
                      </h3>
                      <p className="text-[10px] text-text-muted font-light leading-relaxed">
                        Verify you have compiled the following files before initiating:
                      </p>
                      <div className="space-y-2">
                        {activeProc.documents.map((doc: string, idx: number) => {
                          const checkKey = `${activeProc.id}_${idx}`;
                          const isChecked = !!checkedDocuments[checkKey];
                          return (
                            <button
                              key={idx}
                              onClick={() => toggleCheck(checkKey)}
                              className="w-full text-left flex items-start gap-2.5 p-2 rounded hover:bg-card-bg/40 transition-colors border border-transparent hover:border-border-color/30"
                            >
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-text-muted/60 mt-0.5 shrink-0" />
                              )}
                              <span className={`text-xs font-light leading-relaxed ${isChecked ? "text-text-muted line-through" : "text-foreground"}`}>
                                {doc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Timeline & Governing Laws */}
                    <div className="space-y-4 pt-2">
                      <div className="p-4 rounded-lg bg-card-bg/50 border border-border-color/60 space-y-2">
                        <h4 className="text-[10px] uppercase tracking-wider font-semibold text-text-muted flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-accent-gold" /> Estimated Timeline
                        </h4>
                        <p className="text-xs text-foreground font-light leading-relaxed">
                          {activeProc.timeline}
                        </p>
                      </div>

                      <div className="p-4 rounded-lg bg-card-bg/50 border border-border-color/60 space-y-2">
                        <h4 className="text-[10px] uppercase tracking-wider font-semibold text-text-muted flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-accent-gold" /> Governing Laws
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {activeProc.importantLaws.map((law: string, idx: number) => (
                            <span key={idx} className="text-[10px] bg-background border border-border-color/70 px-2 py-0.5 rounded text-foreground font-light">
                              {law}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Notes / Alert Callout */}
                {(activeProc.notes || activeProc.source) && (
                  <div className="p-4 rounded-lg bg-accent-gold/5 border border-accent-gold/15 space-y-2 pt-3">
                    {activeProc.notes && (
                      <div className="flex gap-2 text-xs text-text-muted leading-relaxed font-light">
                        <AlertTriangle className="w-4 h-4 text-accent-gold shrink-0 mt-0.5" />
                        <div className="text-[11px] leading-relaxed">
                          <strong className="font-semibold text-foreground uppercase tracking-wide mr-1">Note:</strong> 
                          {activeProc.notes}
                        </div>
                      </div>
                    )}
                    {activeProc.source && (
                      <div className="text-[10px] text-text-muted font-light text-right">
                        Source: {activeProc.source}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[400px]">
                <Compass className="w-12 h-12 text-accent-gold/40" />
                <h3 className="font-semibold text-foreground">Select a Procedure</h3>
                <p className="text-xs text-text-muted max-w-sm font-light">
                  Please click on a procedure from the left sidebar menu to view its timeline, documents, and instructions.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
