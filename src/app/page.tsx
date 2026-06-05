import React from "react";
import Link from "next/link";
import {
  FileText,
  BookOpen,
  Scale,
  MessageSquare,
  FileEdit,
  Compass,
  ArrowRight,
  Shield,
  Newspaper,
} from "lucide-react";

export default function Home() {
  const landingFeatures = [
    {
      title: "AI Document & Risk Analyzer",
      description: "Upload contracts, agreements, and notices. Get summaries, risk score gauges, threat clause warnings, and applicable acts indices.",
      icon: FileText,
      color: "text-blue-400",
    },
    {
      title: "Indian Law Knowledge Hub",
      description: "Search Indian Acts (IPC/BNS, CrPC, Contract Act, DPDP 2023) with AI-powered simplified summaries.",
      icon: BookOpen,
      color: "text-emerald-400",
    },
    {
      title: "Case Law & Precedent Search",
      description: "Search Supreme/High Court judgments. View summaries, ratios, and similar precedent recommendations.",
      icon: Scale,
      color: "text-purple-400",
    },
    {
      title: "Legal Chatbot",
      description: "Ask natural language legal questions and get context-aware, grounded responses on citizen legal rights.",
      icon: MessageSquare,
      color: "text-pink-400",
    },
    {
      title: "Legal Document Drafting Assistant",
      description: "Draft Indian law compliant legal documents like RTI applications, consumer complaints, agreements, and affidavits with a premium signature-overlay print engine.",
      icon: FileEdit,
      color: "text-cyan-400",
    },
    {
      title: "Procedure Navigator",
      description: "Step-by-step guidance and checklists for property registration, company formation, and filing FIRs.",
      icon: Compass,
      color: "text-orange-400",
    },
    {
      title: "Latest Legal News",
      description: "Track the latest Supreme/High Court judgements, bills, acts, and state notifications with rich filtering parameters.",
      icon: Newspaper,
      color: "text-rose-400",
    },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col justify-between">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-accent-gold/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-accent-bronze/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <span className="font-playfair font-bold text-3xl text-gold-gradient tracking-wide">
            LEGAL<span className="text-foreground font-sans text-2xl font-light">ALLY</span>
          </span>
        </div>
        <Link
          href="/dashboard"
          className="btn-gold-gradient px-5 py-2 rounded-full text-sm font-semibold flex items-center gap-2"
        >
          Enter Platform
          <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 py-16 text-center z-10 flex-1 flex flex-col justify-center">
        <div className="space-y-6 max-w-4xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent-gold/10 border border-accent-gold/20 text-accent-gold text-xs font-semibold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" /> Secure & Production Ready AI for Indian Jurisprudence
          </div>
          <h1 className="text-4xl sm:text-6xl font-playfair font-bold tracking-tight leading-[1.1]">
            Empowering Citizens and Counsel with{" "}
            <span className="text-gold-gradient">Intelligent Legal AI</span>
          </h1>
          <p className="text-lg sm:text-xl text-text-muted max-w-2xl mx-auto font-light">
            Redefining legal document analysis, contract risk intelligence, statutory research, and guided draft generation under Indian Law.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <Link
              href="/dashboard"
              className="btn-gold-gradient px-8 py-3.5 rounded-full text-base font-semibold flex items-center gap-2"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a
              href="#features"
              className="bg-card-bg border border-border-color hover:border-accent-gold/50 px-8 py-3.5 rounded-full text-base font-semibold text-foreground transition-all"
            >
              Learn More
            </a>
          </div>
        </div>

        {/* Feature Grid */}
        <section id="features" className="space-y-12 py-16 border-t border-border-color/50">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-playfair font-bold">Comprehensive Suite of Tools</h2>
            <p className="text-text-muted max-w-xl mx-auto text-sm font-light">
              Explore 10 powerful AI tools designed to analyze documents, navigate regulations, and draft agreements securely.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
            {landingFeatures.map((feat, index) => {
              const Icon = feat.icon;
              return (
                <div key={index} className="glass-card p-6 rounded-2xl flex flex-col gap-4">
                  <div className={`p-3 bg-card-bg/80 border border-border-color/60 rounded-xl w-12 h-12 flex items-center justify-center ${feat.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground group-hover:text-accent-gold transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-text-muted font-light leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-color py-8 glass-panel z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-text-muted font-light">
            © {new Date().getFullYear()} LegalAlly. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-text-muted">
            <Link href="#" className="hover:text-accent-gold transition-colors font-light">Privacy Policy</Link>
            <Link href="#" className="hover:text-accent-gold transition-colors font-light">Terms of Service</Link>
            <Link href="#" className="hover:text-accent-gold transition-colors font-light">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
