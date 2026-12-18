// Create or update an admin login for /admin.
//   First (you):  npm run create-admin -- --role superadmin --email you@example.com --name "Joshua" --phone 233241234567 [--store originalz]
//   A store owner: npm run create-admin -- --store originalz --email owner@example.com --name "Kofi" --role owner
// --role: superadmin (you: every store + /platform, notified of every change) | owner (runs one store) | staff (products & orders).
// After the first superadmin exists, owners and staff are easier to add in /admin -> Team.
// --phone is optional (digits with country code) and links this login to the same person's WhatsApp edits.
// The password is asked for at a hidden prompt, so it never lands in your shell history.
import crypto from "node:crypto";
import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const store = args.store, email = String(args.email || "").normalize("NFKC").trim().toLowerCase();
const name = args.name || "Owner", role = args.role || "owner";
const phone = args.phone ? String(args.phone).replace(/\D/g, "") : null;

if (!email || !["superadmin", "owner", "staff"].includes(role) || (role !== "superadmin" && !store)) {
  console.error('Usage: npm run create-admin -- --email <email> --name "<name>" --role superadmin|owner|staff [--store <slug>] [--phone 233...]\n(--store is required for owner and staff)');
  process.exit(1);
}
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
    rl.question(question, (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer); });
  });
}

const password = await askHidden("Password (min 10 characters): ");
if (password.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password.normalize("NFKC"), salt, 64);
const password_hash = `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
let tenant = null;
if (store) {
  const { data, error: tErr } = await db.from("tenants").select("id, name").eq("slug", store).maybeSingle();
  if (tErr || !data) {
    console.error(`No store with slug "${store}".`);
    process.exit(1);
  }
  tenant = data;
}

const { data: existing } = await db.from("admins").select("id, session_version").eq("email", email).maybeSingle();
const row = { tenant_id: tenant?.id ?? null, name, email, password_hash, phone, role };
const { error } = existing
  ? await db.from("admins").update({ ...row, session_version: existing.session_version + 1 }).eq("id", existing.id) // new password logs out old sessions
  : await db.from("admins").insert(row);
if (error) {
  console.error("Failed:", error.message);
  process.exit(1);
}
console.log(`${existing ? "Updated" : "Created"} ${role} login for ${email}${tenant ? ` on ${tenant.name}` : " (all stores)"}. Log in at /admin.`);
