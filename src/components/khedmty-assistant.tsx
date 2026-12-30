"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Message = { role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; messages: Message[]; updatedAt: number };
const STORAGE_KEY = "khedmty-assistant-conversations-v1";
const welcome: Message = { role: "assistant", content: "Welcome to Togarya POS 👋 Ask me about the cashier, the stock, the invoices, the expenses or running the store." };
function makeConversation(): Conversation {
  return { id: crypto.randomUUID(), title: "New chat", messages: [welcome], updatedAt: Date.now() };
}

export function KhedmtyAssistant() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const active = conversations.find((item) => item.id === activeId) ?? conversations[0];
  const messages = active?.messages ?? [];

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) as Conversation[] : [];
      if (Array.isArray(saved) && saved.length && saved.every((item) => item && typeof item.id === "string" && Array.isArray(item.messages))) {
        setConversations(saved);
        setActiveId(saved[0].id);
      } else {
        const first = makeConversation();
        setConversations([first]);
        setActiveId(first.id);
      }
    } catch {
      const first = makeConversation();
      setConversations([first]);
      setActiveId(first.id);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations, ready]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length, activeId]);

  function newConversation() {
    if (busy) return;
    const next = makeConversation();
    setConversations((current) => [next, ...current]);
    setActiveId(next.id);
    setInput("");
  }

  function deleteConversation(id: string) {
    if (busy) return;
    const remaining = conversations.filter((item) => item.id !== id);
    if (remaining.length) {
      setConversations(remaining);
      if (activeId === id) setActiveId(remaining[0].id);
    } else {
      const fresh = makeConversation();
      setConversations([fresh]);
      setActiveId(fresh.id);
    }
  }

  function deleteAllConversations() {
    if (busy) return;
    const fresh = makeConversation();
    setConversations([fresh]);
    setActiveId(fresh.id);
    setInput("");
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || busy || !active) return;
    const nextMessages = [...active.messages, { role: "user" as const, content }];
    const title = active.title === "New chat" ? content.slice(0, 34) : active.title;
    setConversations((current) => current.map((item) => item.id === active.id ? { ...item, title, messages: nextMessages, updatedAt: Date.now() } : item));
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: nextMessages.slice(-10) }) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "The assistant is not available right now.");
      setConversations((current) => current.map((item) => item.id === active.id ? { ...item, messages: [...item.messages, { role: "assistant", content: String(data.reply) }], updatedAt: Date.now() } : item));
    } catch (error) {
      setConversations((current) => current.map((item) => item.id === active.id ? { ...item, messages: [...item.messages, { role: "assistant", content: error instanceof Error ? error.message : "There was a connection problem." }], updatedAt: Date.now() } : item));
    } finally { setBusy(false); }
  }

  return <main dir="rtl" className="min-h-[calc(100dvh-68px)] bg-[#f5f7fb] px-3 pb-8 pt-20 text-[#14213d] sm:px-4 sm:pt-24">
    <section className="mx-auto flex min-h-[min(780px,calc(100dvh-120px))] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="khedmty-assistant-header flex flex-wrap items-center justify-between gap-3 bg-[#14213d] px-4 py-4 text-white sm:px-5">
        <div className="flex items-center gap-3">
          <span className="khedmty-assistant-icon flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-2xl text-white">✦</span>
          <div className="text-right"><h1 className="font-bold">Togarya AI assistant</h1><p className="mt-1 text-xs text-slate-200">Help with running the point of sale and the store</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={newConversation} disabled={busy} className="min-h-10 rounded-xl border border-white/30 bg-white px-3 py-2 text-xs font-bold text-[#14213d] hover:bg-orange-50 disabled:opacity-50">＋ New chat</button>
          <button type="button" onClick={deleteAllConversations} disabled={busy} className="min-h-10 rounded-xl border border-red-200 bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50">Delete all chats</button>
        </div>
      </header>
      <div className="border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {conversations.map((conversation) => <div key={conversation.id} className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button type="button" onClick={() => setActiveId(conversation.id)} className={`max-w-36 truncate rounded-lg px-3 py-2 text-xs font-semibold ${conversation.id === activeId ? "bg-orange-100 text-orange-800" : "text-slate-700 hover:bg-white"}`}>{conversation.title}</button>
            <button type="button" onClick={() => deleteConversation(conversation.id)} aria-label={`Delete the chat ${conversation.title}`} title="Delete the chat" disabled={busy} className="flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50">×</button>
          </div>)}
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 sm:p-6">
        {messages.map((message, index) => <div key={index} className={message.role === "user" ? "mr-5 rounded-2xl rounded-bl-sm bg-orange-500 p-3 text-sm leading-7 text-white sm:mr-16" : "ml-3 rounded-2xl rounded-br-sm border border-slate-200 bg-white p-3 text-sm leading-7 text-slate-800 sm:ml-12"}>{message.content}</div>)}
        {busy && <p className="ml-3 rounded-xl bg-white p-3 text-xs text-slate-600">The assistant is writing...</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-slate-200 bg-white p-3 sm:p-4">
        <input value={input} onChange={(event) => setInput(event.target.value)} maxLength={2000} placeholder="Type your question here..." aria-label="Your message to the assistant" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-orange-400" />
        <button type="submit" disabled={busy || !input.trim()} className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50">Send</button>
      </form>
      <p className="px-3 pb-3 text-center text-[11px] text-slate-500">The chats are kept on this device only. Do not send passwords, verification codes, identity details or card numbers.</p>
    </section>
  </main>;
}
