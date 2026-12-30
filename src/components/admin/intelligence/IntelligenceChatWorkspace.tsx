"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MessageSquarePlus,
  Pin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";

interface ConversationRow {
  id: string;
  title: string;
  is_pinned: boolean;
  updated_at: string;
}

interface MessageRow {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  response_mode: string;
  provider_name?: string;
  sources?: Array<{ module: string; label: string; href: string }>;
  structured_data?: {
    tables?: Array<{ title: string; columns: string[]; rows: Array<Array<string | number>> }>;
    charts?: Array<{ title: string; series: Array<{ label: string; value: number }>; unit?: string }>;
    toolName?: string;
    denied?: boolean;
  };
  follow_ups?: string[];
  created_at: string;
}

interface SavedPromptRow {
  id: string;
  title: string;
  category: string;
  language: string;
  prompt_text: string;
}

interface ProposalRow {
  id: string;
  action_type: string;
  title: string;
  status: string;
  created_at: string;
}

export function IntelligenceChatWorkspace({ initialPrompt }: { initialPrompt?: string }) {
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<SavedPromptRow[]>([]);
  const [proposals, setProposals] = useState<ProposalRow[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [input, setInput] = useState(initialPrompt || "");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadWorkspace = useCallback(async (convId: string | null) => {
    const [chatRes, propRes] = await Promise.all([
      fetch(`/api/admin/intelligence/chat${convId ? `?conversationId=${convId}` : ""}`),
      fetch("/api/admin/intelligence/proposals"),
    ]);
    const cData = await chatRes.json();
    const pData = await propRes.json();
    if (cData.ok) {
      setConversations(cData.conversations ?? []);
      setSavedPrompts(cData.savedPrompts ?? []);
      if (convId) setMessages(cData.messages ?? []);
    }
    if (pData.ok) setProposals(pData.proposals ?? []);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadWorkspace(activeConvId);
    }, 0);
    return () => window.clearTimeout(id);
  }, [activeConvId, loadWorkspace]);

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || sending) return;
    setSending(true);
    setNotice(null);
    if (!textOverride) setInput("");

    try {
      const res = await fetch("/api/admin/intelligence/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId,
          prompt,
          contextRoute: "/admin/intelligence/chat",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.message || "Unable to complete request.");
        return;
      }
      setActiveConvId(data.conversationId);
      await loadWorkspace(data.conversationId);
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
    } finally {
      setSending(false);
    }
  };

  const togglePin = async (conv: ConversationRow) => {
    await fetch("/api/admin/intelligence/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: conv.id, is_pinned: !conv.is_pinned }),
    });
    await loadWorkspace(activeConvId);
  };

  const deleteConv = async (id: string) => {
    await fetch(`/api/admin/intelligence/chat?id=${id}`, { method: "DELETE" });
    if (activeConvId === id) {
      setActiveConvId(null);
      setMessages([]);
    }
    await loadWorkspace(null);
  };

  const decideProposal = async (id: string, decision: "approve" | "cancel") => {
    const res = await fetch("/api/admin/intelligence/proposals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, decision }),
    });
    const d = await res.json();
    setNotice(res.ok ? `Proposal ${decision === "approve" ? "approved & executed" : "cancelled"}.` : d.message || "Action failed.");
    await loadWorkspace(activeConvId);
  };

  const exportMarkdown = () => {
    const md = messages
      .map((m) => `### ${m.role.toUpperCase()} (${m.response_mode})\n\n${m.content}\n`)
      .join("\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `beibac-intelligence-chat.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const filteredConvs = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const pendingProposals = proposals.filter((p) => p.status === "PENDING_APPROVAL");

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">
            BEIBAC Intelligence · Grounded Conversational Workspace
          </p>
          <h1 className="mt-1">AI Business Assistant</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Ask in English, हिंदी, or Hinglish. All numbers are computed deterministically from your authorised Supabase records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setActiveConvId(null); setMessages([]); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" /> New Chat
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={exportMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.12em] cursor-pointer hover:border-[var(--admin-accent)]"
            >
              <Download className="w-3.5 h-3.5" /> Export MD
            </button>
          )}
        </div>
      </div>

      {notice && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{notice}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Conversation History Sidebar */}
        <aside className="lg:col-span-3 admin-card p-4 space-y-3 max-h-[640px] overflow-y-auto overscroll-contain">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              aria-label="Search conversations"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search chats..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-[var(--admin-border)] bg-[var(--admin-surface)]"
            />
          </div>

          <div className="space-y-1.5">
            {filteredConvs.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)] py-3">No saved conversations yet.</p>
            ) : (
              filteredConvs.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-1 px-2.5 py-2 border text-xs ${
                    activeConvId === c.id ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]" : "border-[var(--admin-border)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveConvId(c.id)}
                    className="truncate text-left flex-1 font-medium cursor-pointer"
                  >
                    {c.is_pinned ? "★ " : ""}{c.title}
                  </button>
                  <button type="button" onClick={() => togglePin(c)} aria-label="Pin conversation" className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
                    <Pin className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => deleteConv(c.id)} aria-label="Delete conversation" className="p-1 opacity-70 hover:text-red-700 cursor-pointer">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="pt-3 border-t border-[var(--admin-border)] space-y-1.5">
            <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)] font-semibold">Saved Prompts</p>
            {savedPrompts.slice(0, 6).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => void sendMessage(sp.prompt_text)}
                className="w-full text-left p-2 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] text-xs cursor-pointer"
              >
                <span className="font-semibold block">{sp.title}</span>
                <span className="text-[0.7rem] text-[var(--admin-text-muted)]">{sp.language} · {sp.category}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Chat Thread */}
        <div className="lg:col-span-9 admin-card flex flex-col min-h-[580px]">
          {pendingProposals.length > 0 && (
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] space-y-2">
              <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[var(--admin-accent)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Pending Action Approvals ({pendingProposals.length})
              </p>
              {pendingProposals.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--admin-surface)] p-2.5 border border-[var(--admin-border)]">
                  <span><strong>{p.action_type}:</strong> {p.title}</span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => decideProposal(p.id, "approve")} className="inline-flex items-center gap-1 px-2.5 py-1 bg-burgundy text-ivory uppercase cursor-pointer">
                      <CheckCircle2 className="w-3 h-3" /> Approve
                    </button>
                    <button type="button" onClick={() => decideProposal(p.id, "cancel")} className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--admin-border)] uppercase cursor-pointer">
                      <XCircle className="w-3 h-3" /> Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex-1 p-5 space-y-5 overflow-y-auto overscroll-contain max-h-[500px]">
            {messages.length === 0 ? (
              <div className="py-12 text-center space-y-4">
                <Sparkles className="w-8 h-8 text-[var(--admin-accent)] mx-auto" />
                <div>
                  <h2 className="text-xl font-semibold">Ask BEIBAC Intelligence</h2>
                  <p className="text-sm text-[var(--admin-text-muted)] max-w-md mx-auto mt-1">
                    Query live authorised finance, inventory, events, milestones, and operational records in English, हिंदी, or Hinglish.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                  {savedPrompts.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => void sendMessage(p.prompt_text)}
                      className="px-3 py-2 text-xs border border-[var(--admin-border)] hover:border-[var(--admin-accent)] cursor-pointer"
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`space-y-3 ${m.role === "user" ? "pl-8" : ""}`}>
                  <div
                    className={`p-4 border ${
                      m.role === "user"
                        ? "bg-burgundy text-ivory border-burgundy ml-auto max-w-2xl"
                        : "bg-[var(--admin-surface-alt)] border-[var(--admin-border)]"
                    }`}
                  >
                    {m.role === "assistant" && (
                      <div className="flex items-center justify-between gap-2 mb-2 text-[0.7rem] uppercase tracking-[0.12em] text-[var(--admin-text-muted)]">
                        <span className="font-semibold text-[var(--admin-accent)]">
                          {m.response_mode === "EXTERNAL_LLM"
                            ? `Verified AI (${m.provider_name})`
                            : "Grounded Database Analysis (No External LLM Connected)"}
                        </span>
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard.writeText(m.content); setNotice("Copied response."); }}
                          className="inline-flex items-center gap-1 hover:text-[var(--admin-accent)] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </div>
                    )}

                    <div className="text-sm whitespace-pre-wrap leading-relaxed">{m.content}</div>

                    {/* Structured Tables */}
                    {m.structured_data?.tables?.map((tbl, idx) => (
                      <div key={idx} className="mt-4 overflow-x-auto border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                        <p className="px-3 py-2 text-xs font-semibold border-b border-[var(--admin-border)]">{tbl.title}</p>
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
                              {tbl.columns.map((c) => (
                                <th key={c} className="text-left px-3 py-2 font-semibold">{c}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tbl.rows.map((r, rIdx) => (
                              <tr key={rIdx} className="border-b border-[var(--admin-border)] last:border-0">
                                {r.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3 py-2 tabular-nums">{String(cell)}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}

                    {/* Interactive Recharts Visualisation */}
                    {m.structured_data?.charts?.map((ch, idx) => (
                      <div key={idx} className="mt-4 p-3 border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                        <p className="text-xs font-semibold mb-2">{ch.title}</p>
                        <div className="h-44 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={ch.series}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                              <Tooltip />
                              <Bar dataKey="value" fill="#682D40" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    ))}

                    {/* Clickable Authorised Source References */}
                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[var(--admin-border)] flex flex-wrap gap-2">
                        {m.sources.map((src, idx) => (
                          <Link
                            key={idx}
                            href={src.href}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[0.7rem] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-accent)]"
                          >
                            <strong>{src.module}:</strong> {src.label} <ExternalLink className="w-3 h-3" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Follow-up Suggestions */}
                    {m.follow_ups && m.follow_ups.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {m.follow_ups.map((fu) => (
                          <button
                            key={fu}
                            type="button"
                            onClick={() => void sendMessage(fu)}
                            className="px-2.5 py-1 text-[0.72rem] border border-[var(--admin-accent)]/40 text-[var(--admin-accent)] hover:bg-[var(--admin-accent-soft)] cursor-pointer"
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          {/* Chat Composer */}
          <form
            onSubmit={(e) => { e.preventDefault(); void sendMessage(); }}
            className="p-3.5 border-t border-[var(--admin-border)] flex gap-2"
          >
            <input
              aria-label="Ask BEIBAC Intelligence"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about income, overdue invoices, stock levels, exhibitions, or type in हिंदी / Hinglish..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> {sending ? "Running..." : "Send"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
