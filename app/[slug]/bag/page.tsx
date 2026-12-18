import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { digits, getTenantBySlug } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import Checkout from "@/components/Checkout";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function BagPage({ params }: { params: Promise<{ slug: string }> }) {
  const tenant = await getTenantBySlug((await params).slug);
  if (!tenant) notFound();
  return (
    <main className="bag-page">
      <div className="wrap">
        <Checkout
          slug={tenant.slug}
          storeName={tenant.name}
          currency={process.env.CURRENCY_SYMBOL || "GH₵"}
          wa={digits(tenant.whatsapp_display) || null}
          deliveryInfo={tenant.delivery_info}
          address={tenant.address}
          demo={demoEnabled()}
        />
      </div>
    </main>
  );
}
