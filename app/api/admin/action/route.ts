import { NextResponse } from "next/server";
import { getSession, sameOrigin } from "@/lib/auth";
import { runAdminAction } from "@/lib/adminActions";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  const len = Number(req.headers.get("content-length") || 0);
  if (len > 200_000) return NextResponse.json({ error: "That's too much at once." }, { status: 413 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try {
    const { message, data } = await runAdminAction(s, body as Record<string, unknown>);
    return NextResponse.json({ message, data });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "That didn't work." }, { status: 400 });
  }
}
