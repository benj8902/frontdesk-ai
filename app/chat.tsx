"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };
type ChatProps = {
  slug: string;
  name: string;
  accent?: string;              // the business's brand color (hex)
  variant?: "page" | "embed";   // page: centered card on desktop; embed: fills the widget's iframe
};

export const DEFAULT_ACCENT = "#2563EB";

const assistantBubble =
  "self-start max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-bl-[4px] bg-gray-100 px-3.5 py-2.5 text-sm leading-5 text-gray-900 dark:bg-[#1D2027] dark:text-gray-200";
const userBubble =
  "self-end max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-[4px] bg-[var(--accent)] px-3.5 py-2.5 text-sm leading-5 text-white";

export default function Chat({ slug, name, accent = DEFAULT_ACCENT, variant = "page" }: ChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const greeting = `Hi! I'm the front desk for ${name}. What can I help you with?`;
  const initial = name.trim().charAt(0).toUpperCase();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ business: slug, conversationId, message: text }),
      });
      const data = await res.json();
      if (data.conversationId) setConversationId(data.conversationId);
      if (!res.ok) {
        setMessages(messages); // undo the failed message
        setInput(text);        // give it back so they can retry
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setMessages([...next, { role: "assistant", content: data.answer }]);
    } catch {
      setMessages(messages);
      setInput(text);
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Light or dark follows the visitor's browser setting (Tailwind's dark: = prefers-color-scheme)
  const shell =
    variant === "embed"
      ? "h-dvh"
      : "h-dvh sm:flex sm:items-center sm:justify-center sm:bg-slate-100 sm:p-6 sm:dark:bg-black";
  const card =
    variant === "embed"
      ? "flex h-full flex-col bg-white dark:bg-[#121418]"
      : "flex h-full flex-col overflow-hidden bg-white dark:bg-[#121418] sm:h-[min(720px,calc(100dvh-48px))] sm:w-[420px] sm:rounded-2xl sm:shadow-[0_12px_32px_rgba(15,23,42,0.14)] sm:ring-1 sm:ring-black/5 sm:dark:ring-white/10";

  return (
    <div className={`${shell} font-sans`} style={{ "--accent": accent } as CSSProperties}>
      <main className={card}>
        <header className="flex items-center gap-3 border-b border-gray-200 px-4 py-3 dark:border-[#23272E]">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[15px] font-semibold text-white"
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold text-gray-900 dark:text-gray-100">{name}</h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-600 dark:text-[#A1A7B0]">
              <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-green-600 dark:bg-emerald-400" />
              Replies instantly
            </p>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4">
          <p className={assistantBubble}>{greeting}</p>

          {messages.map((m, i) => (
            <p key={i} className={m.role === "user" ? userBubble : assistantBubble}>
              {m.content}
            </p>
          ))}

          {loading && (
            <div
              aria-label="Assistant is typing"
              className="flex gap-1.5 self-start rounded-2xl rounded-bl-[4px] bg-gray-100 px-4 py-3.5 dark:bg-[#1D2027]"
            >
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  aria-hidden="true"
                  className="h-[7px] w-[7px] animate-bounce rounded-full bg-gray-400 dark:bg-gray-500"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="border-t border-gray-200 px-3 pb-2.5 pt-3 dark:border-[#23272E]">
          <div className="flex items-center gap-2 rounded-full bg-gray-100 py-1 pl-4 pr-1 focus-within:ring-2 focus-within:ring-[var(--accent)] dark:bg-[#1D2027]">
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <input
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder="Type your question…"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-500 dark:text-gray-100 dark:placeholder:text-[#8A919B]"
            />
            <button
              aria-label="Send"
              disabled={loading || !input.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white transition-opacity disabled:opacity-40"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-gray-500 dark:text-[#9AA1AB]">
            Chats are saved so the owner can follow up. Please don&apos;t share payment info.
          </p>
        </form>
      </main>
    </div>
  );
}
