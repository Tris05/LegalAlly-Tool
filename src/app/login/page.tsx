"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Shield, Lock, Mail, AlertCircle, RefreshCw } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, loginWithEmail, loginWithGoogle } = useAuth();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (!loading && user) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError("Please fill in all credentials.");
      return;
    }

    try {
      setAuthLoading(true);
      await loginWithEmail(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("auth/configuration-not-found") || msg.includes("configuration-not-found")) {
        setError("Sign-in method not enabled. Please enable the Email/Password sign-in provider in your Firebase Authentication Console.");
      } else if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password") || msg.includes("auth/user-not-found")) {
        setError("Invalid email address or password. Please double check and try again.");
      } else if (msg.includes("auth/invalid-email")) {
        setError("Please enter a valid email address.");
      } else {
        setError(msg || "Invalid email or password. Please try again.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    try {
      setAuthLoading(true);
      await loginWithGoogle();
      router.push("/dashboard");
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("auth/configuration-not-found") || msg.includes("configuration-not-found")) {
        setError("Google Sign-in is not enabled. Please enable the Google Sign-in provider in your Firebase Authentication Console.");
      } else if (msg.includes("auth/popup-closed-by-user")) {
        setError("Sign-in window closed before completion. Please try again.");
      } else {
        setError(msg || "Failed to sign in with Google.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-accent-gold animate-spin" />
        <p className="text-text-muted text-sm font-light">Checking session status...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col justify-center items-center px-4">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-accent-gold/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-accent-bronze/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Main card */}
      <div className="max-w-md w-full glass-card p-8 rounded-2xl space-y-6 relative z-10 border border-border-color/60 shadow-xl">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="font-playfair font-bold text-3xl text-gold-gradient tracking-wide">
              LEGAL<span className="text-foreground font-sans text-2xl font-light">ALLY</span>
            </span>
          </Link>
          <h2 className="text-xl font-playfair font-bold text-foreground mt-4">Welcome back Counsel</h2>
          <p className="text-xs text-text-muted font-light">Access your intelligent Indian Jurisprudence workspaces</p>
        </div>

        {error && (
          <div className="bg-error/10 border border-error/20 text-error p-3 rounded-lg flex items-start gap-2.5 text-xs animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold tracking-wider text-text-muted">Email Address</label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3 w-4 h-4 text-text-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="counsel@example.com"
                className="w-full bg-background border border-border-color focus:border-accent-gold rounded-xl py-2.5 pl-10 pr-4 text-xs text-foreground outline-none transition-colors"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold tracking-wider text-text-muted">Password</label>
            <div className="relative flex items-center">
              <Lock className="absolute left-3 w-4 h-4 text-text-muted" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-background border border-border-color focus:border-accent-gold rounded-xl py-2.5 pl-10 pr-4 text-xs text-foreground outline-none transition-colors"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="w-full btn-gold-gradient py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {authLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Shield className="w-4 h-4" /> Sign In securely
              </>
            )}
          </button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-border-color" />
          <span className="flex-shrink mx-4 text-[10px] text-text-muted uppercase tracking-wider font-semibold">Or Continue With</span>
          <div className="flex-grow border-t border-border-color" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={authLoading}
          className="w-full bg-card-bg hover:bg-card-hover-bg border border-border-color text-foreground py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Sign in with Google
        </button>

        <p className="text-center text-xs text-text-muted font-light">
          New to LegalAlly?{" "}
          <Link href="/signup" className="text-accent-gold font-semibold hover:underline">
            Register Account
          </Link>
        </p>
      </div>
    </div>
  );
}
