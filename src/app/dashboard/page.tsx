"use client";

import React, { useState } from "react";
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

const mockMonthlyData = [
  { name: "Jan", documents: 12 },
  { name: "Feb", documents: 19 },
  { name: "Mar", documents: 15 },
  { name: "Apr", documents: 27 },
  { name: "May", documents: 32 },
  { name: "Jun", documents: 45 },
];

const mockRiskData = [
  { name: "High Risk", value: 4, color: "#ef4444" },
  { name: "Medium Risk", value: 12, color: "#f59e0b" },
  { name: "Low Risk", value: 38, color: "#10b981" },
];

const mockActivities = [
  {
    id: 1,
    title: "Employment Agreement NDA",
    status: "Analyzed",
    risk: "Low Risk",
    riskColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    time: "2 hours ago",
  },
  {
    id: 2,
    title: "Commercial Property Lease",
    status: "Analyzed",
    risk: "High Risk",
    riskColor: "text-red-400 bg-red-400/10 border-red-400/20",
    time: "4 hours ago",
  },
  {
    id: 3,
    title: "RTI Draft - Property Dispute",
    status: "Generated",
    risk: "Compliant",
    riskColor: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    time: "1 day ago",
  },
];

const stats = [
  { name: "Documents Processed", value: "54", icon: FileText, change: "+14% this month", color: "text-blue-400" },
  { name: "Risk Alerts Flagged", value: "8", icon: AlertTriangle, change: "-12% improvement", color: "text-red-400" },
  { name: "Latest Legal Briefs", value: "7 new", icon: Newspaper, change: "Updated today", color: "text-emerald-400" },
  { name: "Resolved Enquiries", value: "142", icon: MessageSquare, change: "Chatbot assistance", color: "text-accent-gold" },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("all");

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
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockMonthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4af37" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#d4af37" stopOpacity={0}/>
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
          </div>
        </div>

        {/* Risk Distribution Chart */}
        <div className="glass-card p-6 rounded-xl space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Contract Portfolio Risks</h3>
            <p className="text-xs text-text-muted font-light">Ratio of clauses classified by threat level</p>
          </div>

          <div className="h-44 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={mockRiskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {mockRiskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#12141c", borderColor: "#1e293b", color: "#f3f4f6" }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center text */}
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-bold">54</span>
              <span className="text-[10px] text-text-muted uppercase font-semibold">Total Contracts</span>
            </div>
          </div>

          <div className="space-y-2">
            {mockRiskData.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-text-muted">{item.name}</span>
                </div>
                <span className="font-semibold text-foreground">
                  {Math.round((item.value / 54) * 100)}% ({item.value})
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
              {mockActivities.map((act) => (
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
              ))}
            </div>
          </div>

          <Link href="/analyzer" className="mt-4 text-xs text-accent-gold hover:text-accent-gold-hover font-semibold flex items-center justify-center gap-1.5 transition">
            View All Documents
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
