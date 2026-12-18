import { NextResponse } from "next/server";
import { requirePermission, sameOrigin } from "@/lib/auth";
import { MAX_PHOTO_BYTES, saveOwnerPhoto } from "@/lib/uploads";

export const runtime = "nodejs";

/**
 * One product photo from /admin.
 * - From the Assistant: waits (unused) until the AI attaches it to an item.
 * - From the product form (?for=editor): marked used straight away, the form attaches it.
 */
export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const forEditor = new URL(req.url).searchParams.get("for") === "editor";
  const s = await requirePermission(forEditor ? "products" : "assistant");
  if ("error" in s) return NextResponse.json({ error: s.error }, { status: s.status });

  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return NextResponse.json({ error: "No photo received." }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: "That photo is too large (max 8 MB)." }, { status: 413 });

  try {
    const saved = await saveOwnerPhoto(s.tenant, s.actor, Buffer.from(await file.arrayBuffer()), { used: forEditor });
    return NextResponse.json(saved);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed." }, { status: 400 });
  }
}
