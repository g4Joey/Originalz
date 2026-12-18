"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark } from "./Logo";

type Msg = { role: "user" | "assistant"; text: string; failed?: boolean };

function getSessionId(): string {
  const fresh = () => crypto.randomUUID();
  try {
    const existing = localStorage.getItem("chat-session");
    if (existing && /^[a-zA-Z0-9-]{8,64}$/.test(existing)) return existing;
    const id = fresh();
    localStorage.setItem("chat-session", id);
    return id;
  } catch {
    return fresh(); // storage blocked: session lasts for this page only
  }
}

const SUGGESTIONS = ["What's on sale?", "Do you have Sambas in 42?", "How does delivery work?"];

/** Customer shopping assistant (Pro plan). Optimistic: your message shows at once; failures can be retried. */
export default function ChatWidget({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", text: `Hi! 👋 I'm the ${name} assistant. Ask me what's in stock, sizes, prices or delivery, and I can place an order request for you.` },
  ]);
  const session = useRef<string>("");
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    session.current = getSessionId();
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, open, busy]);
  useEffect(() => { if (open) field.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function deliver(text: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, sessionId: session.current, message: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 429) throw new Error(String(res.status));
      setMsgs((m) => [...m, { role: "assistant", text: data.reply ?? "Sorry, something went wrong." }]);
    } catch {
      setMsgs((m) => m.map((x, k) => (k === m.length - 1 && x.role === "user" ? { ...x, failed: true } : x)));
    } finally {
      setBusy(false);
    }
  }

  function send(text: string) {
    const t = text.trim().slice(0, 1000);
    if (!t || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: t }]);
    if (!navigator.onLine) {
      setMsgs((m) => m.map((x, k) => (k === m.length - 1 ? { ...x, failed: true } : x)));
      return;
    }
    void deliver(t);
  }

  function retry(k: number) {
    const msg = msgs[k];
    setMsgs((m) => m.map((x, j) => (j === k ? { ...x, failed: false } : x)));
    void deliver(msg.text);
  }

  return (
    <div className={`chat${open ? " is-open" : ""}`}>
      {open && (
        <div className="chat-panel" role="dialog" aria-modal="false" aria-label={`Chat with ${name}`}>
          <div className="chat-head">
            <LogoMark size={34} spin={false} />
            <div className="chat-head-text">
              <strong>{name} assistant</strong>
              <span>{online ? "Usually replies in seconds" : "You're offline"}</span>
            </div>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
          </div>
          <div className="chat-body" aria-live="polite">
            {msgs.map((m, k) => (
              <div key={k} className={`bubble ${m.role}${m.failed ? " is-failed" : ""}`}>
                {m.text}
                {m.failed && (
                  <button type="button" className="retry" onClick={() => retry(k)}>
                    {online ? "Couldn't send · Tap to retry" : "Offline · tap to retry when you're back"}
                  </button>
                )}
              </div>
            ))}
            {busy && <div className="bubble assistant typing" aria-label="Assistant is typing"><i /><i /><i /></div>}
            {msgs.length === 1 && !busy && (
              <div className="suggestions">
                {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => send(s)}>{s}</button>)}
              </div>
            )}
            <div ref={end} />
          </div>
          <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <label className="sr-only" htmlFor="chat-field">Message</label>
            <textarea
              id="chat-field"
              ref={field}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
              placeholder="Ask about sizes, prices, delivery…"
              maxLength={1000}
            />
            <button type="submit" className="send" disabled={busy || !input.trim()} aria-label="Send">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor" /></svg>
            </button>
          </form>
        </div>
      )}
      <button type="button" className="chat-fab" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Close chat" : "Chat with us"}>
        {open ? "✕" : <><span className="fab-dot" aria-hidden="true" />Ask us</>}
      </button>
    </div>
  );
}
