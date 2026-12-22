"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LogoMark } from "../Logo";
import ProductArt from "../ProductArt";
import { Switch } from "./Panels";
import { readUserText, splitReplies, type ChatChange, type ChatEvent } from "@/lib/chatEvents";
import type { Act, AdminProduct } from "./types";

type OrderBrief = { id: string; ref: string; total: string; customer: string; status: string; created_at: string; lines: { name: string; size: string; qty: number; image: string | null }[] };
type Step = { name: string; state: "start" | "ok" | "error" };
type Card = "price" | "stock" | "soldout" | "orders";
type Msg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: number;
  photos?: string[];
  photoCount?: number;
  uploadIds?: number[];
  steps?: Step[];
  changes?: ChatChange[];
  card?: Card;
  live?: boolean; // still being written
  error?: string;
  retry?: boolean; // nothing was changed, so sending it again is safe
};
type Pending = { key: string; preview: string; id?: number; error?: string };

/** What each tool is doing, in the owner's words. */
const STEP: Record<string, [string, string]> = {
  list_products: ["Looking through your items", "Looked through your items"],
  add_product: ["Adding the item", "Added the item"],
  add_photos_to_product: ["Adding the photos", "Added the photos"],
  remove_product_photo: ["Removing the photo", "Removed the photo"],
  update_price: ["Changing the price", "Changed the price"],
  edit_product: ["Updating the item", "Updated the item"],
  add_color: ["Adding the colour", "Added the colour"],
  set_color_stock: ["Updating sizes", "Updated sizes"],
  remove_color: ["Removing the colour", "Removed the colour"],
  set_stock: ["Updating stock", "Updated stock"],
  set_product_visibility: ["Updating the shop", "Updated the shop"],
  set_sale: ["Starting the sale", "Started the sale"],
  end_sale: ["Ending the sale", "Ended the sale"],
  feature_product: ["Updating the hero", "Updated the hero"],
  set_section: ["Updating the homepage", "Updated the homepage"],
  find_official_match: ["Looking for the official photo", "Checked for an official photo"],
  set_official_link: ["Reading the official page", "Read the official page"],
  approve_official_match: ["Saving your answer", "Saved your answer"],
  set_hours: ["Updating opening hours", "Updated opening hours"],
  set_banner: ["Putting up the banner", "Put up the banner"],
  remove_banner: ["Taking down the banner", "Took down the banner"],
  update_business_info: ["Updating store details", "Updated store details"],
  list_orders: ["Checking orders", "Checked orders"],
  set_order_status: ["Updating the order", "Updated the order"],
};
const stepLabel = (s: Step) => {
  const l = STEP[s.name] ?? ["Working on it", "Finished a step"];
  return s.state === "start" ? `${l[0]}…` : s.state === "ok" ? l[1] : `${l[0]}: didn't work`;
};

const QUICK: { card: Card | "add"; label: string; hint: string; icon: string }[] = [
  { card: "add", label: "Add an item", hint: "Send photos, sizes and price", icon: "M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM12 9v7M8.5 12.5h7" },
  { card: "price", label: "Change a price", hint: "Or put something on sale", icon: "M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8zM8.5 8.5h.01" },
  { card: "stock", label: "Update stock", hint: "Sold out or back in", icon: "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10" },
  { card: "orders", label: "New orders", hint: "Confirm or cancel", icon: "M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9zM9 8V6.5a3 3 0 0 1 6 0V8" },
];
const ASK: Record<Card, string> = { price: "Change a price", stock: "Update stock", soldout: "What's sold out?", orders: "Show new orders" };

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const time = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
function dayName(at: number) {
  const d = new Date(at);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
}

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** **bold**, links and lists only, built as elements (never raw HTML). */
function Rich({ text }: { text: string }) {
  const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*\n]+\*\*|https:\/\/[^\s)]+)/g).map((x, k) =>
      x.startsWith("**") && x.endsWith("**") && x.length > 4 ? <strong key={k}>{x.slice(2, -2)}</strong>
        : x.startsWith("https://") ? <a key={k} href={x} target="_blank" rel="noopener noreferrer">{x.replace(/^https:\/\/(www\.)?/, "").slice(0, 48)}</a>
          : x);
  const out: ReactNode[] = [];
  let items: ReactNode[] = [];
  const flush = () => { if (items.length) { out.push(<ul key={`l${out.length}`}>{items}</ul>); items = []; } };
  for (const line of text.split("\n")) {
    const li = /^\s*[-•*]\s+(.*)$/.exec(line);
    if (li) { items.push(<li key={items.length}>{inline(li[1])}</li>); continue; }
    flush();
    if (line.trim()) out.push(<p key={`p${out.length}`}>{inline(line)}</p>);
  }
  flush();
  return <>{out}</>;
}

export default function Assistant({ store, me, products, orders, changes, sales, history, aiReady, busyAction, act, onChanged, onEdit, onOpenOrders }: {
  store: { id: string; name: string; slug: string; currency: string };
  me: { name: string; role: string };
  products: AdminProduct[];
  orders: OrderBrief[];
  changes: { id: number; undone: boolean }[];
  sales: { monthTotal: number; monthCount: number };
  history: { id: number; role: "user" | "assistant"; content: string; created_at: string }[];
  aiReady: boolean;
  busyAction: string;
  act: Act;
  onChanged: () => void;
  onEdit: (productId: string) => void;
  onOpenOrders: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [mounted, setMounted] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [away, setAway] = useState(false); // scrolled up from the newest message
  const [spoken, setSpoken] = useState(""); // read out by screen readers
  const fileRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const sending = useRef(false);
  const urls = useRef<string[]>([]);
  const startKey = `oz_chat_start:${store.id}`;

  // Bring back the recent conversation (unless "New chat" was pressed since).
  useEffect(() => {
    let from = 0;
    try { from = Number(localStorage.getItem(startKey)) || 0; } catch { /* storage blocked */ }
    setStartedAt(from);
    setMsgs(history.filter((h) => Date.parse(h.created_at) > from).map((h) => {
      const u = h.role === "user" ? readUserText(h.content) : { text: h.content, photoCount: 0 };
      return { id: `h${h.id}`, role: h.role, text: u.text, photoCount: u.photoCount, at: Date.parse(h.created_at) };
    }));
    setMounted(true);
    const net = () => setOffline(!navigator.onLine);
    net();
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    const made = urls.current;
    return () => {
      window.removeEventListener("online", net);
      window.removeEventListener("offline", net);
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow new messages, but never pull the owner down while they're reading back.
  useEffect(() => {
    const el = logRef.current;
    if (el && follow.current && msgs.length) el.scrollTop = el.scrollHeight;
  }, [msgs, mounted]);
  const toBottom = useCallback(() => {
    follow.current = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: calm ? "auto" : "smooth" });
  }, []);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const live = useMemo(() => products.filter((p) => p.visible), [products]);
  const soldOut = useMemo(() => live.filter((p) => !p.inStock), [live]);
  const newOrders = useMemo(() => orders.filter((o) => o.status === "pending"), [orders]);
  const money = (n: number) => `${store.currency}${n.toLocaleString("en-GH")}`;
  const patch = (id: string, f: (m: Msg) => Partial<Msg>) => setMsgs((ms) => ms.map((m) => (m.id === id ? { ...m, ...f(m) } : m)));

  // "Undo" always reverses the newest change, so only that one gets the button.
  const undoable = changes.find((c) => !c.undone)?.id;
  const undone = useMemo(() => new Set(changes.filter((c) => c.undone).map((c) => c.id)), [changes]);

  // ------------------------------------------------------------ photos
  async function addFiles(files: Iterable<File> | null) {
    if (!files) return;
    for (const file of Array.from(files).slice(0, Math.max(0, 6 - pending.length))) {
      const key = newId();
      const preview = URL.createObjectURL(file);
      urls.current.push(preview);
      const bad = !/^image\/(jpeg|png|webp)$/.test(file.type) ? "Use JPG, PNG or WEBP" : file.size > 8 * 1024 * 1024 ? "Max 8 MB" : "";
      setPending((p) => [...p, { key, preview, error: bad || undefined }]);
      if (bad) continue;
      const fd = new FormData();
      fd.append("photo", file);
      try {
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) return window.location.assign("/admin/login");
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setPending((p) => p.map((x) => (x.key === key ? { ...x, id: data.id } : x)));
      } catch (e) {
        setPending((p) => p.map((x) => (x.key === key ? { ...x, error: e instanceof TypeError ? "No connection" : e instanceof Error ? e.message : "Upload failed" } : x)));
      }
    }
  }
  const uploading = pending.some((p) => !p.id && !p.error);
  const ready = pending.filter((p) => p.id);

  // ------------------------------------------------------------ asking the AI
  async function ask(user: Msg) {
    if (sending.current) return;
    sending.current = true;
    const id = newId();
    follow.current = true;
    setBusy(true);
    setMsgs((m) => [...m, { id, role: "assistant", text: "", at: Date.now(), live: true, steps: [] }]);
    const ctl = new AbortController();
    abort.current = ctl;
    let changed = false;
    let finished = false;
    const finish = (p: Partial<Msg>) => {
      finished = true;
      patch(id, () => ({ ...p, live: false, at: Date.now() }));
      setSpoken(splitReplies(p.text ?? "").text || p.error || "");
    };
    try {
      const res = await fetch("/api/admin/chat", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
        body: JSON.stringify({ message: user.text, uploadIds: user.uploadIds ?? [], startedAt }),
      });
      if (res.status === 401) return window.location.assign("/admin/login");
      if (!res.headers.get("content-type")?.includes("ndjson") || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return finish({ error: data.error || "That didn't work. Try again.", retry: data.code !== "ai_off" });
        changed = Boolean(data.changed);
        return finish({ text: String(data.reply ?? "") });
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        buf += dec.decode(value, { stream: !done });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as ChatEvent;
          if (e.t === "text") patch(id, (m) => ({ text: m.text + e.delta }));
          else if (e.t === "tool") {
            patch(id, (m) => e.state === "start"
              ? { text: "", steps: [...(m.steps ?? []), { name: e.name, state: "start" }] }
              : { steps: (m.steps ?? []).map((s, k, all) => (k === all.findLastIndex((x) => x.name === e.name && x.state === "start") ? { ...s, state: e.state } : s)) });
          } else {
            changed = e.changes.length > 0;
            if (e.t === "done") finish({ text: e.reply, changes: e.changes });
            else finish({ text: "", changes: e.changes, error: changed ? `${e.error} The change below did go through.` : e.error, retry: !changed });
          }
        }
        if (done) break;
      }
      if (!finished) {
        changed = true; // can't tell, so reload the store data
        finish({ error: "The connection dropped before I finished. Check Activity to see if the change went through before sending it again." });
      }
    } catch {
      if (ctl.signal.aborted) {
        changed = true;
        finish({ error: "Stopped. If a change had already started, you'll see it in Activity." });
      } else {
        // Failed before any answer came back.
        finish({ error: navigator.onLine ? "Couldn't reach the store. Check your connection and try again." : "You're offline. Try again when you're back.", retry: true });
      }
    } finally {
      sending.current = false;
      abort.current = null;
      setBusy(false);
      if (changed) onChanged();
    }
  }

  function send(raw: string) {
    const text = raw.trim().slice(0, 1000);
    if ((!text && !ready.length) || sending.current || uploading || offline) return;
    const user: Msg = { id: newId(), role: "user", text, at: Date.now(), photos: ready.map((p) => p.preview), uploadIds: ready.map((p) => p.id!) };
    setMsgs((m) => [...m, user]);
    setInput("");
    setPending((p) => p.filter((x) => !x.id && x.error)); // keep only the ones that failed, so they're not lost silently
    void ask(user);
  }
  function retry(failedId: string) {
    const k = msgs.findIndex((m) => m.id === failedId);
    const user = msgs.slice(0, k).findLast((m) => m.role === "user");
    if (!user || sending.current) return;
    setMsgs((m) => m.filter((x) => x.id !== failedId));
    void ask(user);
  }

  /** Buttons that need no AI: they answer straight away with cards built from the live store data. */
  function open(card: Card | "add") {
    if (card === "add") { fileRef.current?.click(); return; }
    follow.current = true;
    const text = card === "price" ? "Which item? Tap one to set its new price or put it on sale."
      : card === "stock" ? "Which item? Flip the switch when it sells out or comes back."
        : card === "soldout" ? (soldOut.length ? `${soldOut.length} item${soldOut.length === 1 ? " is" : "s are"} sold out. Flip the switch when one is back.` : "Nothing is sold out right now.")
          : newOrders.length ? `You have ${newOrders.length} new order${newOrders.length === 1 ? "" : "s"}.` : "No new orders right now. They'll appear here and in Orders as they come in.";
    setMsgs((m) => [...m, { id: newId(), role: "user", text: ASK[card], at: Date.now() }, { id: newId(), role: "assistant", text, card, at: Date.now() }]);
    setSpoken(text);
  }
  function fill(text: string) {
    setInput(text);
    requestAnimationFrame(() => { boxRef.current?.focus(); boxRef.current?.setSelectionRange(text.length, text.length); });
  }
  function newChat() {
    abort.current?.abort();
    const now = Date.now();
    try { localStorage.setItem(startKey, String(now)); } catch { /* storage blocked */ }
    setStartedAt(now);
    setMsgs([]);
    setAway(false);
    follow.current = true;
    boxRef.current?.focus();
  }

  const first = live.find((p) => p.inStock && p.price > 0);
  const second = live.find((p) => p.inStock && p.id !== first?.id);
  const examples = [
    first && `Put ${first.name} on sale for ${Math.max(1, Math.round((first.price * 0.9) / 10) * 10)}`,
    second && `${second.name} is sold out`,
    "Show this week's orders",
    "Banner: Free delivery in Accra this weekend",
  ].filter(Boolean) as string[];
  const offNote = me.role === "superadmin"
    ? "Add ANTHROPIC_API_KEY to the site's settings on Vercel, then redeploy."
    : "Ask your website provider to switch it on.";
  const fresh = mounted && !msgs.length;
  const lastId = msgs[msgs.length - 1]?.id;
  const status = offline ? "Offline" : busy ? "Working…" : aiReady ? "Ready" : "Buttons only: AI is off";

  return (
    <section
      className={`ac${dragging ? " is-dragging" : ""}`}
      aria-label="Store assistant"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
      onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void addFiles(e.dataTransfer.files); } setDragging(false); }}
    >
      <h1 className="sr-only">Assistant</h1>
      <p className="sr-only" role="status">{spoken}</p>
      <header className="ac-head">
        <LogoMark size={36} spin={busy} />
        <div className="ac-head-text">
          <strong>{store.name} assistant</strong>
          <span><i className={`ac-dot${offline || !aiReady ? " is-off" : busy ? " is-busy" : ""}`} />{status}</span>
        </div>
        {msgs.length > 0 && (
          <button type="button" className="ac-new" onClick={newChat}>
            <Icon d="M12 5v14M5 12h14" size={18} /> New chat
          </button>
        )}
      </header>

      <div className="ac-log" ref={logRef} onScroll={(e) => {
        const el = e.currentTarget;
        const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        follow.current = near;
        setAway(!near);
      }}>
        <div className="ac-col">
          {fresh && (
            <div className="ac-welcome">
              <h2>Hi {me.name.split(" ")[0]}, what should we change?</h2>
              <p className="muted">Tap a button, or type it like you&apos;d text a shop assistant. Changes go live straight away and can be undone.</p>
              <div className="ac-glance">
                <button type="button" onClick={() => open("orders")}><strong>{newOrders.length}</strong><span>New orders</span></button>
                <button type="button" onClick={() => open("soldout")}><strong>{soldOut.length}</strong><span>Sold out</span></button>
                <button type="button" onClick={onOpenOrders}><strong>{money(sales.monthTotal)}</strong><span>Sales this month</span></button>
              </div>
              <div className="ac-tiles">
                {QUICK.map((q) => (
                  <button key={q.card} type="button" onClick={() => open(q.card)}>
                    <span className="ac-tile-icon"><Icon d={q.icon} size={22} /></span>
                    <span><strong>{q.label}</strong><small>{q.hint}</small></span>
                  </button>
                ))}
              </div>
              {aiReady ? (
                <div className="ac-examples">
                  <p>Or say something like</p>
                  {examples.map((x) => <button key={x} type="button" onClick={() => fill(x)}>{x}</button>)}
                </div>
              ) : (
                <p className="ac-off"><strong>Typed messages need the AI, which isn&apos;t switched on yet.</strong> {offNote} The buttons above work without it.</p>
              )}
            </div>
          )}

          {msgs.map((m, k) => {
            const { text, replies } = m.role === "assistant" ? splitReplies(m.text) : { text: m.text, replies: [] };
            const newDay = k === 0 || dayName(msgs[k - 1].at) !== dayName(m.at);
            const steps = m.steps ?? [];
            const thinking = m.live && !text && !steps.some((s) => s.state === "start");
            return (
              <Fragment key={m.id}>
                {newDay && <p className="ac-day"><span>{dayName(m.at)}</span></p>}
                {m.role === "user" ? (
                  <div className="ac-me">
                    {m.photos && m.photos.length > 0 && (
                      <div className="ac-photos">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {m.photos.map((src) => <img key={src} src={src} alt="Photo you sent" />)}
                      </div>
                    )}
                    {!m.photos?.length && !!m.photoCount && <span className="ac-photo-note">{m.photoCount} photo{m.photoCount === 1 ? "" : "s"}</span>}
                    {m.text && <div className="ac-me-text">{m.text}</div>}
                    <time>{time(m.at)}</time>
                  </div>
                ) : (
                  <div className="ac-bot">
                    <LogoMark size={30} spin={Boolean(m.live)} />
                    <div className="ac-bot-body">
                      {steps.length > 0 && (
                        <ul className="ac-steps">
                          {steps.map((s, n) => <li key={n} className={`is-${s.state}`}><i aria-hidden="true" />{stepLabel(s)}</li>)}
                        </ul>
                      )}
                      {thinking && <span className="ac-typing" aria-label="Assistant is working"><i /><i /><i /></span>}
                      {text && <div className={`ac-text${m.live ? " is-live" : ""}`}><Rich text={text} /></div>}
                      {m.error && (
                        <div className="ac-error">
                          <p>{m.error}{!aiReady && ` ${offNote}`}</p>
                          {m.retry && !busy && <button type="button" onClick={() => retry(m.id)}>Try again</button>}
                        </div>
                      )}
                      {m.changes && m.changes.length > 0 && (
                        <ul className="ac-changes">
                          {m.changes.map((c) => {
                            const p = c.productId ? byId.get(c.productId) : undefined;
                            const gone = undone.has(c.id);
                            return (
                              <li key={c.id} className={gone ? "is-undone" : ""}>
                                {p ? <Thumb p={p} /> : <span className="ac-tick"><Icon d="M5 12.5l4.5 4.5L19 7.5" /></span>}
                                <span className="ac-change-text"><strong>{c.action}</strong><small>{gone ? "Undone" : "Live on your site"}</small></span>
                                {p && !gone && <button type="button" className="ac-mini" onClick={() => onEdit(p.id)}>Edit</button>}
                                {c.id === undoable && <button type="button" className="ac-mini" disabled={!!busyAction} onClick={() => act({ type: "undo" }, "undo")}>Undo</button>}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {m.changes?.filter((c) => c.official).map((c) => (
                        <figure key={`o${c.id}`} className="ac-official">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={c.official!.image} alt={`Official photo found for ${c.official!.name}`} />
                          <figcaption>
                            <strong>Is this the same item and colour?</strong>
                            <a href={c.official!.link} target="_blank" rel="noopener noreferrer">See it on {c.official!.source || "the brand's site"}</a>
                            {m.id === lastId && !busy && (
                              <span className="ac-replies">
                                <button type="button" onClick={() => send(`Yes, the official photo for ${c.official!.name} is the same item`)}>Yes, use it</button>
                                <button type="button" onClick={() => send(`No, the official photo for ${c.official!.name} is not the same item`)}>No, it&apos;s different</button>
                              </span>
                            )}
                          </figcaption>
                        </figure>
                      ))}
                      {(m.card === "price" || m.card === "stock") && <Picker mode={m.card} products={live} currency={store.currency} busy={busyAction} act={act} onEdit={onEdit} />}
                      {m.card === "soldout" && soldOut.length > 0 && <Picker mode="stock" products={soldOut} currency={store.currency} busy={busyAction} act={act} onEdit={onEdit} />}
                      {m.card === "orders" && newOrders.length > 0 && <OrderCards orders={newOrders} busy={busyAction} act={act} onOpenOrders={onOpenOrders} />}
                      {m.id === lastId && !busy && replies.length > 0 && !m.changes?.some((c) => c.official) && (
                        <div className="ac-replies">{replies.map((r) => <button key={r} type="button" onClick={() => send(r)}>{r}</button>)}</div>
                      )}
                    </div>
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>

      <div className="ac-dock">
        {away && <button type="button" className="ac-latest" onClick={toBottom}><Icon d="M12 5v14M6 13l6 6 6-6" size={16} /> Latest</button>}
        {mounted && msgs.length > 0 && (
          <div className="ac-quick" role="group" aria-label="Quick actions">
            {QUICK.map((q) => <button key={q.card} type="button" onClick={() => open(q.card)}>{q.label}{q.card === "orders" && newOrders.length > 0 && <b>{newOrders.length}</b>}</button>)}
          </div>
        )}
        <form className="ac-composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          {pending.length > 0 && (
            <div className="ac-pending">
              {pending.map((p) => (
                <figure key={p.key} className={p.error ? "is-error" : p.id ? "is-done" : "is-loading"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt="Photo to send" />
                  <figcaption>{p.error ?? (p.id ? "Ready" : "Uploading…")}</figcaption>
                  <button type="button" aria-label="Remove photo" onClick={() => setPending((x) => x.filter((y) => y.key !== p.key))}><span>✕</span></button>
                </figure>
              ))}
            </div>
          )}
          <div className="ac-row">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; void addFiles(f); boxRef.current?.focus(); }} />
            <button type="button" className="ac-attach" aria-label="Add photos" title="Add photos" onClick={() => fileRef.current?.click()}>
              <Icon d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" size={22} />
            </button>
            <label className="sr-only" htmlFor="admin-msg">Message</label>
            <textarea
              id="admin-msg"
              ref={boxRef}
              rows={1}
              value={input}
              maxLength={1000}
              placeholder={pending.length ? "Name, sizes, price, e.g. Samba OG, 40-45, 1450" : "Tell me what to change…"}
              onChange={(e) => setInput(e.target.value)}
              onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); void addFiles(f); } }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); } }}
            />
            {busy ? (
              <button type="button" className="ac-send is-stop" aria-label="Stop" title="Stop" onClick={() => abort.current?.abort()}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg></button>
            ) : (
              <button type="submit" className="ac-send" aria-label={uploading ? "Waiting for photos to upload" : "Send"} title={uploading ? "Waiting for photos to upload" : "Send"} disabled={uploading || offline || (!input.trim() && !ready.length)}><Icon d="M12 19V5M5.5 11.5L12 5l6.5 6.5" size={22} /></button>
            )}
          </div>
        </form>
        {offline && <p className="ac-foot is-warn">You&apos;re offline. What you typed is kept; send it when you&apos;re back.</p>}
      </div>
      {dragging && <div className="ac-drop" aria-hidden="true">Drop photos to add them</div>}
    </section>
  );
}

function Thumb({ p }: { p: AdminProduct }) {
  return (
    <span className="ac-thumb">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.image ? <img src={p.image.url} alt="" loading="lazy" /> : <ProductArt kind={p.art} color={p.color} title="" />}
    </span>
  );
}

/** Pick an item and change it right in the chat. */
function Picker({ mode, products, currency, busy, act, onEdit }: { mode: "price" | "stock"; products: AdminProduct[]; currency: string; busy: string; act: Act; onEdit: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState("");
  const [max, setMax] = useState(5);
  const n = q.trim().toLowerCase();
  const hits = products.filter((p) => !n || `${p.name} ${p.category} ${p.edit.variants.map((v) => `${v.color} ${v.code}`).join(" ")}`.toLowerCase().includes(n));
  return (
    <div className="ac-card">
      {products.length > 5 && (
        <label className="ac-find">
          <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" size={18} />
          <span className="sr-only">Find an item</span>
          <input type="search" value={q} placeholder={`Find one of ${products.length} items`} onChange={(e) => { setQ(e.target.value); setMax(5); }} />
        </label>
      )}
      <ul>
        {hits.slice(0, max).map((p) => (
          <li key={p.id}>
            <div className="ac-item">
              <Thumb p={p} />
              <span className="ac-item-text">
                <strong>{p.name}</strong>
                <small>{currency}{p.price.toLocaleString("en-GH")}{p.wasPrice ? <> <s>{currency}{p.wasPrice.toLocaleString("en-GH")}</s></> : null}{!p.inStock && " · Sold out"}</small>
              </span>
              {mode === "stock"
                ? p.edit.inStock && !p.inStock
                  ? <button type="button" className="ac-mini" onClick={() => onEdit(p.id)}>Add sizes</button>
                  : <Switch label="In stock" on={p.edit.inStock} disabled={busy === `stock-${p.id}`} onChange={(v) => act({ type: "set_stock", productId: p.id, inStock: v }, `stock-${p.id}`)} />
                : <button type="button" className="ac-mini" aria-expanded={openId === p.id} aria-label={`Change price of ${p.name}`} onClick={() => setOpenId(openId === p.id ? "" : p.id)}>{openId === p.id ? "Close" : "Change"}</button>}
            </div>
            {mode === "price" && openId === p.id && <PriceForm p={p} currency={currency} busy={busy} act={act} onDone={() => setOpenId("")} />}
          </li>
        ))}
      </ul>
      {!hits.length && <p className="ac-none">No item matches “{q}”.</p>}
      {hits.length > max && <button type="button" className="ac-more" onClick={() => setMax(max + 10)}>Show more ({hits.length - max})</button>}
    </div>
  );
}

function PriceForm({ p, currency, busy, act, onDone }: { p: AdminProduct; currency: string; busy: string; act: Act; onDone: () => void }) {
  const [price, setPrice] = useState("");
  const [sale, setSale] = useState(true);
  const old = p.wasPrice ?? p.price;
  const n = Number(price.replace(/,/g, ""));
  const valid = price.trim() !== "" && Number.isFinite(n) && n > 0;
  const lower = valid && n < old;
  const save = async (now: number, was: number | null) => { const r = await act({ type: "set_price", productId: p.id, price: now, wasPrice: was }, `price-${p.id}`); if (r.ok) onDone(); };
  const working = busy === `price-${p.id}`;
  return (
    <form className="ac-price" onSubmit={(e) => { e.preventDefault(); if (valid) void save(n, lower && sale ? old : null); }}>
      <label><span>New price ({currency})</span><input inputMode="decimal" autoFocus value={price} placeholder={String(p.price)} onChange={(e) => setPrice(e.target.value)} /></label>
      <button type="submit" className="btn btn-accent" disabled={!valid || working}>{working ? "Saving…" : lower && sale ? "Put on sale" : "Save price"}</button>
      {price.trim() !== "" && !valid && <p className="form-error">Enter a number, like 850.</p>}
      {lower && <Switch label={`Show as a sale (was ${currency}${old.toLocaleString("en-GH")})`} on={sale} onChange={setSale} />}
      {p.wasPrice && !price && <button type="button" className="ac-mini" disabled={working} onClick={() => save(p.wasPrice!, null)}>End the sale, back to {currency}{p.wasPrice.toLocaleString("en-GH")}</button>}
    </form>
  );
}

function OrderCards({ orders, busy, act, onOpenOrders }: { orders: OrderBrief[]; busy: string; act: Act; onOpenOrders: () => void }) {
  return (
    <div className="ac-card">
      <ul>
        {orders.slice(0, 5).map((o) => (
          <li key={o.id} className="ac-order">
            <div className="ac-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="ac-thumb">{o.lines[0]?.image && <img src={o.lines[0].image} alt="" loading="lazy" />}</span>
              <span className="ac-item-text">
                <strong>{o.customer || "Customer"} · {o.total}</strong>
                <small>{o.ref} · {o.lines.map((l) => `${l.qty}× ${l.name}${l.size ? ` (${l.size})` : ""}`).join(", ")}</small>
              </span>
            </div>
            <div className="ac-order-act">
              <button type="button" className="btn btn-accent btn-sm" disabled={!!busy} onClick={() => act({ type: "order_status", orderId: o.id, status: "confirmed" }, `o-${o.id}`)}>Confirm</button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => act({ type: "order_status", orderId: o.id, status: "cancelled" }, `o-${o.id}`)}>Cancel</button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="ac-more" onClick={onOpenOrders}>Open Orders</button>
    </div>
  );
}
