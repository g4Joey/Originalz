import { NextResponse } from "next/server";
import { getAdmin, sameOrigin } from "@/lib/auth";
import { runPlatformAction } from "@/lib/platform";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const me = await getAdmin();
  if (!me) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  if (me.role !== "superadmin") return NextResponse.json({ error: "Platform admins only." }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try {
    return NextResponse.json(await runPlatformAction(me, body as Record<string, unknown>));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "That didn't work." }, { status: 400 });
  }
}
