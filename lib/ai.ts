import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";

export type Tool = {
  def: Anthropic.Tool;
  run: (input: any) => Promise<string>;
};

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
}): Promise<string> {
  const imageBlocks: Anthropic.ImageBlockParam[] = (opts.images ?? [])
    .slice(0, 6)
    .map((url) => ({ type: "image", source: { type: "url", url } }));
  const messages: Anthropic.MessageParam[] = [
    ...opts.history.map((t) => ({ role: t.role, content: t.content })),
    { role: "user", content: imageBlocks.length ? [...imageBlocks, { type: "text", text: opts.userText }] : opts.userText },
  ];

  for (let step = 0; step < 6; step++) {
    const res = await ai().messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 1024,
      system: opts.system,
      tools: opts.tools.map((t) => t.def),
      messages,
    });

    if (res.stop_reason !== "tool_use") {
      const text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      return text || "Done.";
    }

    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of res.content) {
      if (block.type !== "tool_use") continue;
      const tool = opts.tools.find((t) => t.def.name === block.name);
      let out: string;
      try {
        out = tool ? await tool.run(block.input) : `Unknown tool ${block.name}`;
      } catch (e) {
        out = `Error: ${e instanceof Error ? e.message : String(e)}`;
      }
      results.push({ type: "tool_result", tool_use_id: block.id, content: out });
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
): Promise<Turn[]> {
  const since = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(); // last 6 hours only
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
