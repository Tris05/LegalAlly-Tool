"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  MessageSquare,
  Send,
  Activity,
  Bot,
  User as UserIcon,
  Plus,
  Compass,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const CONVERSATION_SUGGESTIONS = [
  "How can I file an RTI application in Delhi?",
  "What is the penalty for bouncing a cheque under Section 138?",
  "What are the mandatory clauses in an Indian Rent Agreement?",
  "Explain the basic steps to file a consumer court complaint.",
];

export default function LegalChatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I am your LegalAlly Assistant. Ask me any legal questions regarding Indian civil, criminal, labour, or digital laws.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(CONVERSATION_SUGGESTIONS);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchCachedQuestions = async () => {
    try {
      const res = await fetch("/api/chat");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.questions && data.questions.length > 0) {
          // Prepend cached questions to suggestions and ensure uniqueness
          const combined = Array.from(new Set([...data.questions, ...CONVERSATION_SUGGESTIONS]));
          setSuggestions(combined.slice(0, 8)); // Display up to 8 items
        }
      }
    } catch (e) {
      console.error("Failed to load cached questions:", e);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    fetchCachedQuestions();
  }, []);

  const handleSend = async (messageText: string) => {
    if (!messageText.trim()) return;

    const userMessage: Message = { role: "user", content: messageText };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      // Prepare history format
      const history = messages.slice(1).map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messageText, history }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch response");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      
      // Update cached suggestions after a successful response
      fetchCachedQuestions();
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error connecting to AI server. Please check your credentials." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6">
        <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
          Legal Chatbot
        </h1>
        <p className="text-text-muted text-sm mt-1 font-light">
          Ask legal questions in natural language. Get immediate context-aware briefings, references, and citizen guidelines.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 h-[calc(100vh-280px)] min-h-[500px]">
        {/* Left prompt helper suggestions panel */}
        <div className="hidden lg:flex flex-col lg:col-span-1 glass-card p-6 rounded-xl space-y-4 h-full overflow-y-auto">
          <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold flex items-center gap-2">
            <Compass className="w-4 h-4" /> Prompt Advisor
          </h3>
          <p className="text-xs text-text-muted font-light leading-relaxed">
            Click any prompt below to quickly query LegalAlly about common Indian legal guidelines.
          </p>
          <div className="space-y-3 pt-2">
            {suggestions.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => handleSend(suggestion)}
                className="w-full text-left p-3.5 bg-card-bg/40 hover:bg-card-bg border border-border-color hover:border-accent-gold/40 rounded-lg text-xs font-light text-text-muted hover:text-foreground transition-all leading-relaxed"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Right chat logs feed and input panel */}
        <div className="lg:col-span-3 flex flex-col glass-card rounded-xl h-full overflow-hidden border border-border-color">
          {/* Chat feed */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.map((m, idx) => {
              const isAssistant = m.role === "assistant";
              return (
                <div
                  key={idx}
                  className={`flex gap-4 max-w-3xl ${isAssistant ? "" : "ml-auto flex-row-reverse"}`}
                >
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${
                    isAssistant
                      ? "bg-accent-gold/10 border-accent-gold/30 text-accent-gold"
                      : "bg-accent-bronze/25 border-accent-gold/20 text-foreground"
                  }`}>
                    {isAssistant ? <Bot className="w-4 h-4" /> : <UserIcon className="w-4 h-4" />}
                  </div>

                  <div className={`p-4 rounded-xl text-sm leading-relaxed font-light ${
                    isAssistant
                      ? "bg-card-bg/40 border border-border-color/60 text-foreground"
                      : "bg-accent-gold/10 border border-accent-gold/20 text-foreground"
                  }`}>
                    {/* Render message with linebreaks and markup basic render */}
                    <div className="whitespace-pre-line space-y-2">
                      {m.content}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-accent-gold/10 border border-accent-gold/30 text-accent-gold flex items-center justify-center shrink-0 animate-pulse">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-xl bg-card-bg/40 border border-border-color/60 flex items-center gap-2">
                  <Activity className="w-4 h-4 animate-spin text-accent-gold" />
                  <span className="text-xs text-text-muted font-light">Analyzing precedents...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form chat input block */}
          <div className="border-t border-border-color p-4 bg-card-bg/40">
            <form onSubmit={handleFormSubmit} className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about legal rights, act sections, consumer forums..."
                className="flex-1 bg-card-bg border border-border-color focus:border-accent-gold rounded-lg px-4 py-2.5 text-sm outline-none text-foreground placeholder:text-text-muted transition-colors"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="btn-gold-gradient px-5 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
