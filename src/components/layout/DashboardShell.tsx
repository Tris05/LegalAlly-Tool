"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  Scale,
  MessageSquare,
  FileEdit,
  Compass,
  Menu,
  X,
  User,
  Settings,
  Bell,
  Search,
  LogOut,
  Newspaper,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const navigationItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "AI Document & Risk Analyzer", href: "/analyzer", icon: FileText },
  { name: "Indian Law Knowledge Hub", href: "/knowledge-hub", icon: BookOpen },
  { name: "Case Law & Precedents", href: "/case-law", icon: Scale },
  { name: "Legal Chatbot", href: "/chatbot", icon: MessageSquare },
  { name: "Legal Document Drafting Assistant", href: "/forms", icon: FileEdit },
  { name: "Procedure Navigator", href: "/procedures", icon: Compass },
  { name: "Latest Legal News", href: "/news", icon: Newspaper },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-accent-gold animate-spin" />
        <p className="text-text-muted text-sm font-light">Loading platform context...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Prevent flash of page content before redirect
  }

  const displayName = user?.displayName || (user?.email ? user.email.split("@")[0] : "Counsel");
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Navbar */}
      <header className="glass-panel border-b border-border-color sticky top-0 z-40 h-16 flex items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-lg text-text-muted hover:text-foreground hover:bg-card-bg transition"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="font-playfair font-bold text-2xl text-gold-gradient tracking-wide">
              LEGAL<span className="text-foreground font-sans text-xl font-light">ALLY</span>
            </span>
          </Link>
        </div>

        {/* Search and User Utilities */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center bg-card-bg border border-border-color rounded-full px-3 py-1.5 w-64 focus-within:border-accent-gold transition-colors">
            <Search className="w-4 h-4 text-text-muted mr-2" />
            <input
              type="text"
              placeholder="Search laws, cases..."
              className="bg-transparent text-sm w-full outline-none text-foreground placeholder:text-text-muted"
            />
          </div>

          <button className="p-2 rounded-full text-text-muted hover:text-accent-gold hover:bg-card-bg transition relative">
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full" />
            <Bell className="w-5 h-5" />
          </button>

          <button className="p-2 rounded-full text-text-muted hover:text-accent-gold hover:bg-card-bg transition">
            <Settings className="w-5 h-5" />
          </button>

          <div className="h-6 w-[1px] bg-border-color" />

          {/* User Profile */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-accent-bronze/30 border border-accent-gold/40 flex items-center justify-center text-accent-gold font-semibold text-sm">
              {initials}
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-xs font-semibold text-foreground">
                {displayName}
              </p>
              <p className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                Indian Jurisdiction
              </p>
            </div>
            
            <button
              onClick={() => logout()}
              title="Sign Out"
              className="p-1.5 rounded-lg text-text-muted hover:text-error hover:bg-card-bg transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex relative">
        {/* Desktop Sidebar (Left) */}
        <aside className="hidden md:flex flex-col w-64 border-r border-border-color glass-panel p-4 gap-2 shrink-0">
          <nav className="flex-1 space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                    isActive
                      ? "bg-accent-gold/10 text-accent-gold border-l-2 border-accent-gold pl-2"
                      : "text-text-muted hover:text-foreground hover:bg-card-bg"
                  }`}
                >
                  <Icon className={`w-4 h-4 transition-colors ${
                    isActive ? "text-accent-gold" : "text-text-muted group-hover:text-accent-gold"
                  }`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
          
          <div className="border-t border-border-color pt-4 px-2">
            <p className="text-[11px] text-text-muted text-center">
              © {new Date().getFullYear()} LegalAlly India.
            </p>
            <p className="text-[10px] text-center text-accent-gold font-light mt-0.5">
              Production Ready AI
            </p>
          </div>
        </aside>

        {/* Mobile Menu Panel */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            {/* Sidebar content */}
            <div className="relative flex flex-col w-full max-w-xs bg-card-bg border-r border-border-color p-5 gap-4">
              <div className="flex items-center justify-between pb-4 border-b border-border-color">
                <span className="font-playfair font-bold text-xl text-gold-gradient tracking-wide">
                  LEGAL<span className="text-foreground font-sans text-base font-light">ALLY</span>
                </span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-text-muted hover:text-foreground hover:bg-background transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
                {navigationItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        isActive
                          ? "bg-accent-gold/10 text-accent-gold border-l-2 border-accent-gold pl-2"
                          : "text-text-muted hover:text-foreground hover:bg-background"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-border-color pt-4 text-center">
                <p className="text-xs text-text-muted">© {new Date().getFullYear()} LegalAlly</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-x-hidden p-6 md:p-8">
          <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
