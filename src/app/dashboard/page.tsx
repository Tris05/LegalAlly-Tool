"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  ShieldAlert,
  BookOpen,
  Scale,
  MessageSquare,
  FileEdit,
  Compass,
  TrendingUp,
  AlertTriangle,
  FileCheck,
  Shield,
  ArrowRight,
  Plus,
  Newspaper,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";
import { useAuth } from "@/context/AuthContext";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from "recharts";

export default function Dashboard() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!user) return;

    async function fetchDashboard() {
      if (!user) return;
      try {
        setLoadingData(true);
        const docRef = doc(db, "user_dashboards", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setDashboardData(docSnap.data());
        } else {
          // Initialize default document for new user (0 and empty values as requested)
          const newDoc = {
            documentsProcessed: 0,
            riskAlertsFlagged: 0,
            latestBriefsCount: 0,
            resolvedEnquiries: 0,
            monthlyActivity: [
              { name: "Jan", documents: 0 },
              { name: "Feb", documents: 0 },
              { name: "Mar", documents: 0 },
              { name: "Apr", documents: 0 },
              { name: "May", documents: 0 },
              { name: "Jun", documents: 0 }
            ],
            riskDistribution: [
              { name: "High Risk", value: 0, color: "#ef4444" },
              { name: "Medium Risk", value: 0, color: "#f59e0b" },
              { name: "Low Risk", value: 0, color: "#10b981" }
            ],
            recentAudits: []
          };
          await setDoc(docRef, newDoc);
          setDashboardData(newDoc);
        }
      } catch (error: any) {
        console.warn("Failed to load dashboard statistics:", error);
        setError(error.message || "Failed to load dashboard data.");
      } finally {
        setLoadingData(false);
      }
    }

    fetchDashboard();
  }, [user]);

  if (error) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <AlertTriangle className="w-12 h-12 text-accent-gold animate-pulse" />
          <h2 className="text-xl font-playfair font-bold text-foreground">Database Access Error</h2>
          <p className="text-xs text-text-muted max-w-md text-center leading-relaxed font-light">
            {error.includes("permission") || error.includes("Permission")
              ? "Database permission denied. Please verify that your Firestore Security Rules allow read/write access to the 'user_dashboards' collection."
              : error}
          </p>
          <div className="text-[10px] text-text-muted font-sans mt-4 max-w-sm text-center bg-card-bg/50 border border-border-color p-3 rounded">
            <strong>Troubleshooting Tip:</strong> Ensure that the Firestore Security Rules permit read/write access to the <code>user_dashboards</code> collection for authenticated users.
          </div>
        </div>
      </DashboardShell>
    );
  }

  if (loadingData || !dashboardData) {
    return (
      <DashboardShell>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border-color pb-6">
          <div className="space-y-2">
            <div className="h-8 w-48 bg-card-bg rounded animate-pulse" />
            <div className="h-4 w-72 bg-card-bg rounded animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card p-6 rounded-xl h-32 animate-pulse bg-card-bg/50" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 glass-card p-6 rounded-xl h-80 animate-pulse bg-card-bg/50" />
          <div className="glass-card p-6 rounded-xl h-80 animate-pulse bg-card-bg/50" />
        </div>
      </DashboardShell>
    );
  }

  const documentsProcessed = dashboardData.documentsProcessed || 0;
  const riskAlertsFlagged = dashboardData.riskAlertsFlagged || 0;
  const latestBriefsCount = dashboardData.latestBriefsCount || 0;
  const resolvedEnquiries = dashboardData.resolvedEnquiries || 0;

  const stats = [
    {
      name: "Documents Processed",
      value: documentsProcessed.toString(),
      icon: FileText,
      change: documentsProcessed > 0 ? "+100% activity" : "No activity recorded",
      color: "text-blue-400"
    },
    {
      name: "Risk Alerts Flagged",
      value: riskAlertsFlagged.toString(),
      icon: AlertTriangle,
      change: riskAlertsFlagged > 0 ? "attention required" : "No activity recorded / clean",
      color: "text-red-400"
    },
    {
      name: "Latest Legal Briefs",
      value: latestBriefsCount > 0 ? `${latestBriefsCount} new` : "No activity recorded",
      icon: Newspaper,
      change: latestBriefsCount > 0 ? "Updated today" : "No activity recorded",
      color: "text-emerald-400"
    },
    {
      name: "Resolved Enquiries",
      value: resolvedEnquiries.toString(),
      icon: MessageSquare,
      change: resolvedEnquiries > 0 ? "Chatbot assistance active" : "No activity recorded",
      color: "text-accent-gold"
    },
  ];

  const monthlyActivity = dashboardData.monthlyActivity || [];
  const riskDistribution = dashboardData.riskDistribution || [];
  const recentAudits = dashboardData.recentAudits || [];

  const totalRiskValue = riskDistribution.reduce((acc: number, item: any) => acc + item.value, 0);
  const displayRiskData = totalRiskValue > 0
    ? riskDistribution
    : [{ name: "No activity recorded", value: 1, color: "#374151" }]; // gray placeholder

  return (
    <DashboardShell>
      {/* Welcome banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border-color pb-6">
        <div>
          <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
            Counsel Dashboard
          </h1>
          <p className="text-text-muted text-sm mt-1 font-light">
            Welcome back. Monitor compliance risk analytics, statutory indices, and legal updates.
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/analyzer"
            className="btn-gold-gradient px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Analyze Document
          </Link>
          <Link
            href="/news"
            className="bg-card-bg border border-border-color hover:border-accent-gold/40 text-foreground px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition"
          >
            <Newspaper className="w-4 h-4 text-accent-gold" />
            Legal News
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="glass-card p-6 rounded-xl flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                  {stat.name}
                </span>
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div className="mt-4">
                <span className="text-3xl font-bold tracking-tight text-foreground">
                  {stat.value}
                </span>
                <p className="text-xs text-text-muted mt-1.5 flex items-center gap-1 font-light">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  {stat.change}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Document Analytics Chart */}
        <div className="lg:col-span-2 glass-card p-6 rounded-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-foreground">Activity Overview</h3>
              <p className="text-xs text-text-muted font-light">Volume of legal documents analyzed monthly</p>
            </div>
            <span className="text-xs text-accent-gold font-semibold uppercase tracking-wider bg-accent-gold/10 px-2.5 py-1 rounded-full">
              Live Feed
            </span>
          </div>

          <div className="h-64 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={monthlyActivity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d4af37" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#d4af37" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#12141c", borderColor: "#1e293b", color: "#f3f4f6" }}
                    labelStyle={{ fontWeight: "bold", color: "#d4af37" }}
                  />
                  <Area type="monotone" dataKey="documents" stroke="#d4af37" strokeWidth={2} fillOpacity={1} fill="url(#colorDocs)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full bg-card-bg/20 rounded animate-pulse" />
            )}
          </div>
        </div>

        {/* Risk Distribution Chart */}
        <div className="glass-card p-6 rounded-xl space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Contract Portfolio Risks</h3>
            <p className="text-xs text-text-muted font-light">Ratio of clauses classified by threat level</p>
          </div>

          <div className="h-44 w-full flex items-center justify-center relative">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart>
                  <Pie
                    data={displayRiskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {displayRiskData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#12141c", borderColor: "#1e293b", color: "#f3f4f6" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full bg-card-bg/20 rounded animate-pulse" />
            )}
            {/* Center text */}
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-bold">{documentsProcessed}</span>
              <span className="text-[10px] text-text-muted uppercase font-semibold">Total Drafts</span>
            </div>
          </div>

          <div className="space-y-2">
            {riskDistribution.map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-text-muted">{item.name}</span>
                </div>
                <span className="font-semibold text-foreground">
                  {totalRiskValue > 0 ? `${Math.round((item.value / totalRiskValue) * 100)}% (${item.value})` : "0% (0)"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature Navigation & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Features Quick Access Grid */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-semibold text-foreground">Active Workspaces</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/analyzer" className="glass-card p-5 rounded-xl flex items-start gap-4 group">
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg group-hover:bg-blue-500/20 transition-all">
                <FileText className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground group-hover:text-accent-gold transition-colors text-sm">
                  AI Document Analyzer
                </h4>
                <p className="text-xs text-text-muted font-light leading-relaxed">
                  Extract legal jargon, summarize terms, and compare contracts side-by-side.
                </p>
              </div>
            </Link>

            <Link href="/analyzer" className="glass-card p-5 rounded-xl flex items-start gap-4 group">
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg group-hover:bg-amber-500/20 transition-all">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground group-hover:text-accent-gold transition-colors text-sm">
                  Document Risk Audit
                </h4>
                <p className="text-xs text-text-muted font-light leading-relaxed">
                  Identify high-liability clauses, indemnity commitments, and calculate compliance scores.
                </p>
              </div>
            </Link>

            <Link href="/knowledge-hub" className="glass-card p-5 rounded-xl flex items-start gap-4 group">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg group-hover:bg-emerald-500/20 transition-all">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground group-hover:text-accent-gold transition-colors text-sm">
                  Indian Law Knowledge Hub
                </h4>
                <p className="text-xs text-text-muted font-light leading-relaxed">
                  Look up provisions, sections, and simplified AI break-downs of statutory Acts.
                </p>
              </div>
            </Link>

            <Link href="/case-law" className="glass-card p-5 rounded-xl flex items-start gap-4 group">
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-lg group-hover:bg-purple-500/20 transition-all">
                <Scale className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground group-hover:text-accent-gold transition-colors text-sm">
                  Judgments & Precedent Search
                </h4>
                <p className="text-xs text-text-muted font-light leading-relaxed">
                  Retrieve historical judgments from Supreme/High Courts and read AI summaries.
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Activity List */}
        <div className="glass-card p-6 rounded-xl flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Recent Audits</h3>
            <div className="space-y-3">
              {recentAudits.length > 0 ? (
                recentAudits.map((act: any) => (
                  <div key={act.id} className="p-3 rounded-lg bg-card-bg/50 border border-border-color/60 flex items-center justify-between text-sm">
                    <div className="space-y-1">
                      <p className="font-medium text-foreground">{act.title}</p>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-text-muted font-light">{act.status}</span>
                        <span className="text-[10px] text-text-muted font-light">•</span>
                        <span className="text-text-muted font-light">{act.time}</span>
                      </div>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${act.riskColor}`}>
                      {act.risk}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-text-muted italic py-8 text-center bg-card-bg/30 border border-dashed border-border-color/40 rounded-lg">
                  No activity recorded / No documents generated yet
                </div>
              )}
            </div>
          </div>

          <Link href="/forms" className="mt-4 text-xs text-accent-gold hover:text-accent-gold-hover font-semibold flex items-center justify-center gap-1.5 transition">
            View All Documents
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
