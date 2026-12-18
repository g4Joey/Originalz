import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";
import { LogoMark } from "@/components/Logo";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const order = String((await searchParams).order ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  if (await getSession()) redirect(order ? `/admin?order=${order}` : "/admin");
  return (
    <main className="admin-login">
      <div className="login-card">
        <LogoMark size={64} />
        <h1>Store admin</h1>
        <p className="muted">Log in to update your store with the assistant.</p>
        <LoginForm order={order} />
      </div>
    </main>
  );
}
