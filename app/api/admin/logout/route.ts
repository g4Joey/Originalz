import { NextResponse } from "next/server";
import { sameOrigin, SESSION_COOKIE, STORE_COOKIE } from "@/lib/auth";

export async function POST() {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(STORE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
