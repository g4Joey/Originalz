import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Platform", robots: { index: false, follow: false } };

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return <div className="admin">{children}</div>;
}
