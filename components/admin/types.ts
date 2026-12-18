import type { CardData } from "@/lib/cards";

export type EditorVariant = { id?: string; color: string; code: string; sizes: string[]; inStock: boolean; images: { url: string; official: boolean }[] };
export type EditorData = {
  id?: string;
  name: string; brand: string; category: string; audience: string;
  price: number; wasPrice: number | null; description: string;
  isOriginal: boolean; featured: boolean; visible: boolean; inStock: boolean;
  sizes: string[]; variants: EditorVariant[];
};
export type AdminProduct = CardData & { visible: boolean; edit: EditorData & { id: string } };
export type TypeRow = { name: string; visible: boolean; count: number };
export type Settings = {
  name: string; tagline: string; about: string; address: string; phone: string; whatsapp_display: string;
  delivery_info: string; banner_text: string; banner_active: boolean; theme_color: string;
};
export type HourRow = { weekday: number; open_time: string; close_time: string; closed: boolean };
export type Team = {
  admins: { id: string; name: string; email: string; phone: string; role: string }[];
  numbers: { phone: string; name: string }[];
};
export type ActResult = { ok: boolean; data?: Record<string, unknown> };
export type Act = (body: Record<string, unknown>, key: string) => Promise<ActResult>;
