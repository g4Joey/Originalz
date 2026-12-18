import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { listStores } from "@/lib/platform";
import PlatformApp from "@/components/admin/PlatformApp";

export const dynamic = "force-dynamic";

/** Superadmin console: every store on this deployment. */
export default async function PlatformPage() {
  if (!process.env.SUPABASE_URL || !process.env.SESSION_SECRET) redirect("/admin");
  const me = await getAdmin();
  if (!me) redirect("/admin/login");
  if (me.role !== "superadmin") redirect("/admin");
  const stores = await listStores();
  return <PlatformApp me={{ name: me.name }} stores={stores} />;
}
