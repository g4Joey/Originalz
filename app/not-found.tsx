import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="not-found">
      <LogoMark size={88} />
      <p className="eyebrow">404</p>
      <h1>This item has sold or moved.</h1>
      <p className="muted">The link may be old, or the item has been taken down. Fresh stock lands every week.</p>
      <Link className="btn btn-accent btn-lg" href="/">Back to the shop</Link>
    </main>
  );
}
