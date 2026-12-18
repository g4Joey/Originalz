import { redirect } from "next/navigation";
import { demoEnabled } from "@/lib/demo";

/** "/" on the main deployment goes to the default store (custom domains are handled in middleware.ts). */
export default function Home() {
  const store = process.env.DEFAULT_STORE || (demoEnabled() ? "originalz" : "");
  if (store && /^[a-z0-9-]{1,60}$/.test(store)) redirect(`/${store}`);
  return (
    <main className="wrap" style={{ padding: "4rem 1.25rem" }}>
      <h1>Store engine is running</h1>
      <p>Stores live at <code>/&lt;slug&gt;</code>. Set <code>DEFAULT_STORE</code> to choose which one opens here.</p>
    </main>
  );
}
