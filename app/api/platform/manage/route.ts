import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdmin, sameOrigin, STORE_COOKIE, sessionCookieOptions } from "@/lib/auth";

export const runtime = "nodejs";

/** Superadmin: choose which store /admin works on. */
export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const me = await getAdmin();
  if (!me) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  if (me.role !== "superadmin") return NextResponse.json({ error: "Platform admins only." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.tenantId ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Unknown store" }, { status: 400 });
  const { data } = await db().from("tenants").select("id").eq("id", id).maybeSingle();
  if (!data) return NextResponse.json({ error: "Unknown store" }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STORE_COOKIE, id, sessionCookieOptions);
  return res;
}
