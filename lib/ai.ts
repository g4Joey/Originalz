import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";

export type Tool = {
  def: Anthropic.Tool;
  run: (input: any) => Promise<string>;
};

/** Live progress for a chat screen: text as it's written, and each tool as it starts and ends. */
export type AgentEvents = {
  text?: (delta: string) => void;
  tool?: (name: string, state: "start" | "ok" | "error") => void;
};

/** False when no Claude key is set, so the admin can say so instead of failing on every message. */
export const aiReady = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

type Turn = { role: "user" | "assistant"; content: string };

let anthropic: Anthropic | null = null;
export const ai = () => (anthropic ??= new Anthropic()); // reads ANTHROPIC_API_KEY

/**
 * Runs Claude with a FIXED set of tools. The model can only change data by
 * calling one of these tools; it never writes HTML or raw database queries.
 */
export async function runAgent(opts: {
  system: string;
  tools: Tool[];
  history: Turn[];
  userText: string;
  /** Public image URLs (our own storage) for Claude to look at, e.g. the owner's product photos. */
  images?: string[];
  on?: AgentEvents;
  signal?: AbortSignal;
}): Promise<string> {
  const imageBlocks: Anthropic.ImageBlockParam[] = (opts.images ?? [])
    .slice(0, 6)
    .map((url) => ({ type: "image", source: { type: "url", url } }));
  const messages: Anthropic.MessageParam[] = [
    ...opts.history.map((t) => ({ role: t.role, content: t.content })),
    { role: "user", content: imageBlocks.length ? [...imageBlocks, { type: "text", text: opts.userText }] : opts.userText },
  ];

  for (let step = 0; step < 6; step++) {
    opts.signal?.throwIfAborted(); // stopped by the user: don't start another step
    const params: Anthropic.MessageCreateParamsNonStreaming = {
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 8000, // includes the model's thinking; replies themselves are kept short by the prompt
      system: opts.system,
      tools: opts.tools.map((t) => t.def),
      messages,
    };
    let res: Anthropic.Message;
    if (opts.on) {
      const stream = ai().messages.stream(params, { signal: opts.signal });
      stream.on("text", (delta) => opts.on?.text?.(delta));
      res = await stream.finalMessage();
    } else {
      res = await ai().messages.create(params, { signal: opts.signal });
    }

    if (res.stop_reason !== "tool_use") {
      const text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      // Never say "Done" when the reply was cut off or refused: nothing may have happened.
      return text || (res.stop_reason === "end_turn" ? "Done." : "Sorry, I couldn't finish that. Please try again in fewer words.");
    }

    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of res.content) {
      if (block.type !== "tool_use") continue;
      const tool = opts.tools.find((t) => t.def.name === block.name);
      let out: string;
      let failed = !tool;
      opts.on?.tool?.(block.name, "start");
      try {
        out = tool ? await tool.run(block.input) : `Unknown tool ${block.name}`;
      } catch (e) {
        out = `Error: ${e instanceof Error ? e.message : String(e)}`;
        failed = true;
      }
      opts.on?.tool?.(block.name, failed ? "error" : "ok");
      results.push({ type: "tool_result", tool_use_id: block.id, content: out, is_error: failed });
    }
    messages.push({ role: "user", content: results });
  }
  return "Sorry, that took too many steps. Please try a simpler request.";
}

/** Recent conversation, cleaned so roles alternate and it starts with the user. */
export async function loadHistory(
  tenantId: string,
  phone: string,
  channel: "owner" | "whatsapp" | "web",
  limit = 10,
  /** Ignore anything older than this ("New chat" in /admin). */
  startedAt = 0,
): Promise<Turn[]> {
  const since = new Date(Math.max(Date.now() - 6 * 60 * 60 * 1000, startedAt)).toISOString(); // last 6 hours only
  const { data } = await db()
    .from("messages")
    .select("role, content")
    .eq("tenant_id", tenantId)
    .eq("phone", phone)
    .eq("channel", channel)
    .gte("created_at", since)
    .order("id", { ascending: false })
    .limit(limit);

  const turns: Turn[] = [];
  for (const m of (data ?? []).reverse() as Turn[]) {
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) last.content += `\n${m.content}`;
    else turns.push({ role: m.role, content: m.content });
  }
  while (turns.length && turns[0].role !== "user") turns.shift();
  // The new user message is appended by runAgent, so history must end on the assistant.
  if (turns.length && turns[turns.length - 1].role === "user") turns.pop();
  return turns;
}

export type ChatRow = { id: number; role: "user" | "assistant"; content: string; created_at: string };

/** This admin's own recent assistant chat (last 3 days), oldest first, to show again after a refresh. */
export async function recentChat(tenantId: string, actor: string, limit = 40): Promise<ChatRow[]> {
  const { data } = await db()
    .from("messages")
    .select("id, role, content, created_at")
    .eq("tenant_id", tenantId)
    .eq("phone", actor)
    .eq("channel", "owner")
    .gte("created_at", new Date(Date.now() - 3 * 864e5).toISOString())
    .order("id", { ascending: false })
    .limit(limit);
  return ((data ?? []) as ChatRow[]).reverse();
}

export async function saveTurns(
  tenantId: string,
  phone: string,
  channel: "owner" | "whatsapp" | "web",
  userText: string,
  reply: string,
) {
  await db().from("messages").insert([
    { tenant_id: tenantId, phone, channel, role: "user", content: userText.slice(0, 2000) },
    { tenant_id: tenantId, phone, channel, role: "assistant", content: reply.slice(0, 2000) },
  ]);
}
