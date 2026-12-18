import crypto from "crypto";
import { db, type Tenant } from "./db";

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Detect the real image type from the file's first bytes; the declared type can't be trusted. */
export function sniffImage(buf: Buffer): "jpeg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

/**
 * Store an owner's product photo and record it as an unused upload, so the next
 * add_product / add_photos_to_product attaches it. Photos for the /admin product form are
 * saved as already used (the form attaches them itself). Throws a user-friendly message.
 */
export async function saveOwnerPhoto(t: Tenant, actor: string, buf: Buffer, opts: { used?: boolean } = {}): Promise<{ id: number; url: string }> {
  if (buf.length > MAX_PHOTO_BYTES) throw new Error("That photo is too large (max 8 MB).");
  const kind = sniffImage(buf);
  if (!kind) throw new Error("Please send the photo as JPG, PNG or WEBP.");
  const path = `${t.id}/${crypto.randomUUID()}.${kind === "jpeg" ? "jpg" : kind}`;
  const up = await db().storage.from("products").upload(path, buf, { contentType: `image/${kind}` });
  if (up.error) throw new Error("Sorry, I couldn't save that photo. Please try again.");
  const url = db().storage.from("products").getPublicUrl(path).data.publicUrl;
  const { data, error } = await db().from("owner_uploads").insert({ tenant_id: t.id, phone: actor, url, used: opts.used === true }).select("id, url").single();
  if (error) throw new Error("Sorry, I couldn't save that photo. Please try again.");
  return data as { id: number; url: string };
}
