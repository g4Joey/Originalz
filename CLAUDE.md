# Project context for Claude Code

## What this is
A multi-client template I (Joshua) sell to small businesses in Ghana: a clothing/sneaker store website that the owner updates by WhatsApp, plus an optional AI shopping assistant for customers. Inspired by agencies offering "website + WhatsApp AI assistant" for ~GH₵800 setup + GH₵500/month. One deployment serves many stores (`/<slug>`, or a custom domain via `middleware.ts`).

Plans: **basic** = owner edits by WhatsApp; **pro** = also an AI customer assistant on WhatsApp + website chat widget (`tenants.plan`).

**Flagship store: Originalz** (`/originalz`): Joshua's own genuine-adidas resale shop in Accra (run with his brother). Its design is the template's storefront.
- Owner can also edit in the web admin `/admin` (same AI + tools as WhatsApp, with photo upload + vision). Logins: `admins` table, created with `npm run create-admin`.
- Edits go live instantly; `superadmin` admins (Joshua) get a WhatsApp alert per change in any store (`lib/notify.ts`), and `/admin` → Activity shows everything with undo.
- **Roles** (`admins.role`, permissions in `lib/auth.ts`): `superadmin` = all stores + `/platform` (`lib/platform.ts`: create store, plan, pause, brand-photo mode; picks the store via cookie `oz_store`) + permanent delete; `owner` = everything in own store; `staff` = products + orders. `/admin` tabs: Assistant, Orders, Products (form editor `lib/productEditor.ts`, Removed list), Types (`tenants.categories`, `lib/categories.ts`, hidden type hides its items), Homepage, Settings (details, hours, own password), Team (logins with temp passwords, WhatsApp editor numbers), Activity. The open tab is in the URL (`?tab=`). All actions in `lib/adminActions.ts` are permission-checked and logged; team/platform changes are logged but not undoable.
- **Assistant tab** (`components/admin/Assistant.tsx`, styles `.ac-*`): chat that streams from `/api/admin/chat` (one JSON object per line, types in `lib/chatEvents.ts`): text, tool steps, then a receipt of changes read back from `change_log`. Buttons and cards (price, stock, orders) use `/api/admin/action`, so they work without the AI key. A reply ending in `>> A | B` shows quick-reply buttons. Recent chat comes back after refresh; "New chat" only ignores older messages, it doesn't delete them. Needs `ANTHROPIC_API_KEY` for typed messages.
- Pull down to refresh (`components/PullToRefresh.tsx`) runs only in the iPhone home-screen app; browsers have their own. `refreshSite` must use the route pattern (`/[slug]`), a real slug refreshes nothing.
- Homepage sections (fixed list in `lib/sections.ts`) can be shown/hidden/reordered by chat (`set_section`) or in `/admin`.
- No Supabase env → **demo mode** (`lib/demo.ts`): read-only Originalz demo store, so the site can be previewed.
- Originalz uses **official adidas photos** (owner's choice, items are genuine): `lib/officialCatalog.ts` (real colourways + assets.adidas.com images, placeholder GH₵ prices) feeds demo mode and `supabase/seed.sql` (regenerate with `node scripts/gen-seed.mjs`; push new catalogue items to the live store with `node --env-file=.env.local scripts/add-catalog-items.mjs`, matched by name; `site` says which adidas site an entry links to; each variant line ends with the sizes in stock). `scripts/replace-catalog.mjs [--dry]` makes the live store match the catalogue: adds missing items, hides the rest (logged, restorable). Current stock = Decathlon Ghana, Dec 2026. Images are labelled "Official adidas image". SVG art (`components/ProductArt.tsx`) is only the fallback when an item has no photo.
- **Colour variants:** `products.variants` jsonb `[{id, color, code, images:[{url, official}], sizes (in stock), in_stock}]`; `products.sizes` is the full range, sizes missing from a variant show crossed out. Helpers in `lib/variants.ts` (an item with no variants acts as one). Owner tools: `add_color`, `set_color_stock`, `remove_color`.
- **On-site ordering:** bag in localStorage (`lib/cart.ts`) → `/[slug]/bag` checkout → `POST /api/orders` re-prices everything from the DB, rate-limited, honeypot; order gets a 6-char `ref`, owners get a WhatsApp alert, customer can also send it on WhatsApp. `/admin` → Orders tab confirms/cancels (logged, undoable). The product page's "Order on WhatsApp" goes through the same checkout (`/bag?via=whatsapp`), so the order is saved before WhatsApp opens. Orders tab shows sales totals (confirmed only, this month in `BUSINESS_TZ_OFFSET`) and "Record a sale" (`order_add`) for sales agreed in a chat or the shop (agreed price, undoable).
- **Men / Women / Kids:** `products.audience` (men | women | kids | unisex; unisex shows under Men and Women), helpers in `lib/audience.ts`. Homepage section `audiences`, shop filter `?for=`, header links; owner sets it via `add_product`/`edit_product`.
- Hero (`components/HeroShowcase.tsx`) shows today's best deals (biggest discount first); text ring hugs the card.

## Stack
Next.js 15 (App Router, TypeScript) · Supabase (Postgres + Storage bucket `products`) · Anthropic Claude API (tool use + server-side web search) · WhatsApp Cloud API · Vercel.
Setup steps, env vars and costs: see `README.md`. Database: `supabase/schema.sql`, demo data: `supabase/seed.sql`.

## Core flows
- **Owner adds an item:** sends photo(s) → stored + recorded in `owner_uploads` (photos without a caption just get "📸 saved") → caption/text → Claude calls `add_product`, which attaches the owner's unused uploads from the last 30 min.
- **Official brand media (opt-in per store, `official_media_mode`: off | link_only | image_and_link):** only for items the owner says are original. `find_official_match` searches ONLY the brand's own domains (`lib/brands.ts`), reads the page's og:image, saves it as `pending` and sends it to the owner. It goes live only after the owner replies "yes" (`approve_official_match`). The owner's real photos stay on the page, labelled.
- **Customers (pro):** search items, get links/photos, place order REQUESTS (`orders`); the owner confirms with "confirm <REF>".

## Safety rules — do not weaken these
1. **Fixed edit actions only.** The AI changes data ONLY through the tools in `lib/ownerTools.ts`, each with input validation (`lib/validate.ts`). Never add a tool that writes HTML/CSS/code, runs raw SQL or edits arbitrary fields.
2. **Every edit is logged with before/after** in `change_log` (`logChange` in `lib/changes.ts`) so "undo" works. New edit tools must log their changes too. "Delete" = hide (`visible=false`).
3. **Whitelisted editors only.** Only numbers in `owner_numbers` get owner tools. Customers get `lib/customerTools.ts` (read-only + order requests) and must never get edit tools.
4. `undo`, `history`, `help` are handled in code in `app/api/whatsapp/route.ts`, not by the AI.
5. Webhooks are verified with the `X-Hub-Signature-256` HMAC; duplicates are ignored via `processed_messages`.
6. Official brand images only for owner-stated original items, and only after the owner approves.

## Key files
- `app/[slug]/layout.tsx` (store shell), `components/StoreSections.tsx` (homepage sections), `components/Tilt.tsx` (3D hover/touch), `components/Logo.tsx`
- `app/admin/*`, `app/platform/*`, `app/api/admin/*`, `app/api/platform/*`, `components/admin/AdminApp.tsx` + `Panels.tsx` + `PlatformApp.tsx`, `lib/auth.ts` (scrypt + signed cookie, rate limits in `rate_events`), `lib/adminActions.ts`
- `app/api/whatsapp/route.ts` — webhook, owner vs customer routing, photo uploads
- `app/api/chat/route.ts` — website chat endpoint (pro)
- `lib/ownerTools.ts`, `lib/customerTools.ts` — the AI's toolsets + system prompts
- `lib/officialMedia.ts`, `lib/brands.ts` — official brand matching
- `lib/ai.ts` — Claude tool loop + conversation memory (`messages` table)
- `app/[slug]/page.tsx` (storefront), `app/[slug]/p/[id]/page.tsx` (product page), `components/ChatWidget.tsx`

## Status
Typecheck + build pass; storefront, colour/size picker, zoom, bag and demo checkout verified in the browser (desktop + 390px). Admin roles, product editor, types, settings, team and `/platform` typecheck and build but need Supabase to run. **Not yet run against a real Supabase / Anthropic / WhatsApp** — admin login, AI chat and uploads are untested end to end. Next: run schema + seed in the Supabase project, set env, `npm run create-admin -- --role superadmin …`, test /admin and /platform.
Quality bar: the user-level `build-standards` skill.
Known caveats: owner alerts outside WhatsApp's 24h window need an approved template; some brand sites block bots (falls back to link only); the Anthropic web search tool must be enabled in the Console.

## Conventions
- Currency via `CURRENCY_SYMBOL` (default GH₵); timezone offset via `BUSINESS_TZ_OFFSET` (Ghana +00:00).
- WhatsApp numbers stored as digits only with country code (e.g. 233241234567).
- Keep bot replies short, WhatsApp style.
