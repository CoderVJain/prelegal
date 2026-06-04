"use client";

import { useEffect, useRef, useState } from "react";
import type { NdaFormData } from "@/lib/nda";

interface ChatMessage {
  role: "assistant" | "user";
  content: string;
}

interface NdaChatProps {
  data: NdaFormData;
  docName: string;
  onChange: (next: NdaFormData) => void;
}

/**
 * Freeform chat that drafts the Mutual NDA. Each turn posts the conversation
 * and the current field values to /api/chat; the assistant's reply is shown and
 * the returned field values drive the live preview.
 */
export default function NdaChat({ data, docName, onChange }: NdaChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: `Hi! I'll help you put together a ${docName}. To start, who are the two companies entering into this agreement?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, data, doc_name: docName }),
      });
      if (!res.ok) throw new Error(`Chat failed: ${res.status}`);
      const body = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: body.reply }]);
      onChange(body.data as NdaFormData);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.map((message, i) => (
          <div
            key={i}
            className={
              message.role === "user" ? "flex justify-end" : "flex justify-start"
            }
          >
            <div
              className={
                message.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-sm bg-brand-blue px-4 py-2.5 text-sm text-white"
                  : "max-w-[85%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-sm text-navy shadow-sm"
              }
            >
              {message.content}
            </div>
          </div>
        ))}
        {busy ? (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-sm text-brand-gray shadow-sm">
              Assistant is typing&hellip;
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <div className="mt-4 flex items-end gap-2 border-t border-slate-200 pt-4">
        <textarea
          rows={2}
          className="min-h-11 flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy shadow-sm outline-none transition focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/30 placeholder:text-slate-400"
          placeholder="Type your answer…"
          value={input}
          disabled={busy}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          onClick={send}
          disabled={busy || !input.trim()}
          className="rounded-lg bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send
        </button>
      </div>
    </div>
  );
}
