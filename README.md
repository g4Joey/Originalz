# WhatsApp-Managed Clothing Store + AI Assistant (multi-client template)

A website template for clothing and sneaker stores that the owner updates by texting WhatsApp. One deployment serves all your clients: each store is at `/<slug>` or on its own domain, and every item has its own shareable page (`/<slug>/p/<id>`) that shows a photo and price when the link is shared on WhatsApp.

**Basic plan, for the owner:**
- Snap a photo and send it with a caption, e.g. *"Adidas Samba, white/black, sizes 40-45, 950, original"*. The item goes live with its photo, price, sizes and category.
- Text changes: *"Samba is now 900"*, *"Samba sold out"*, *"add these photos to the cargo pants"*, *"banner: 10% off sneakers this weekend"*.
- **Official brand media (optional):** for *original* branded items, the system can find the brand's own product image and page, such as the official adidas.com page for that sneaker and colourway. The site then shows it with a **"View on adidas.com"** button, which builds customer trust. The owner approves every match first.
- Change history with **undo**.

**Pro plan (paid add-on), for customers:**
- The same AI answers customers on WhatsApp **and** in a chat bubble on the site: what's in stock, sizes, prices, delivery and hours.
- It sends item photos and links in the chat, including the official brand link when one is approved.
- It takes **order requests** (item, size, quantity, pickup or delivery). The owner gets an alert and replies *"confirm AB12CD"*.

Stack: Next.js 15 · Supabase (Postgres + photo storage) · Claude API (tool use + web search) · WhatsApp Cloud API · Vercel.

---

## How adding an item works

```
Owner sends 1–3 photos ──► each photo saved to storage + owner_uploads (unused)
     │                       (photos without a caption just get "📸 saved")
     ▼
Caption / text with details ──► Claude reads name, brand, colour, sizes, price, "original"
     ▼
add_product ──► attaches the owner's unused photos from the last 30 min ──► item is live
     ▼  (only if item is ORIGINAL and the store's official media setting isn't "off")
find_official_match ──► web search limited to the BRAND'S OWN domains (lib/brands.ts)
     ▼                     server opens that page and reads its official product image
Owner receives the official image + link on WhatsApp: "Same item and colour? yes / no"
     ▼
"yes" ──► approve_official_match ──► site shows the official image (labelled) + "View on adidas.com"
"no"  ──► rejected; owner can paste the correct official link instead
```

### Official media settings (per store, changed by WhatsApp)
| Setting | What customers see on original items |
|---|---|
| `off` | Only the owner's photos |
| `link_only` | Owner's photos + "View on adidas.com" button |
| `image_and_link` | Official product image (labelled *"Official image · adidas.com"*) + the owner's photos (labelled *"Actual item (our photo)"*) + the button |

The owner can say *"turn on official brand images"*, *"links only"* or *"turn off official images"*.

### Built-in trust protections
- Official media is **only** used for items the **owner says are original**. Marking an item as not original removes its official media at once.
- The search is **limited to the brand's own websites** (e.g. adidas.com, nike.com), never resellers or random sites. Add the brands your clients sell to `lib/brands.ts`.
- **Nothing official goes live without the owner's "yes"**. This catches a wrong colourway or model.
- The owner's real photos always stay on the page, clearly labelled, so customers see the actual item they'll receive.

> ⚠️ **Tell your clients:** only mark items "original" if they're genuine. Showing a brand's official images next to a fake is misleading and can break counterfeit and consumer-protection laws. Brands also have their own rules about how retailers use their images. The safest setting is `link_only`, and `image_and_link` suits authorised or genuine resellers. This isn't legal advice, so check for your market. Official images are linked from the brand's site, not copied, so one may disappear if the brand changes its page. The owner's photo still shows if that happens.

---

## Safety design (whole system)
| Rule | How it's enforced |
|---|---|
| **Fixed edit actions only** | The AI can only call the tools in `lib/ownerTools.ts`: add or edit items, price, stock, photos, hide or show, official media, hours, banner, store info and orders. No tool writes HTML, code or SQL, and every input is checked. |
| **Change history + undo** | Every edit stores a before/after snapshot. **"undo"** reverses the latest change, and sending it again steps further back. **"history"** lists recent changes. "Deleting" only hides things, so nothing is lost. |
| **Whitelisted editors only** | Only numbers in `owner_numbers` can edit. Everyone else gets the customer assistant, which has **no edit tools**, so customers can't change prices however they phrase it. |
| **Genuine webhooks only** | Meta's `X-Hub-Signature-256` is checked on every request, and duplicate deliveries are ignored. |
| **Database locked down** | Row Level Security is on. The public can only read visible items, and only the server can write. |
| **Abuse limits** | Website chat: 8 messages a minute per session. Photos: JPG, PNG or WEBP, max 8 MB. Messages are capped at 1,000 characters. |

---

## Setup (about 1–2 hours the first time)

### 1. Supabase
1. Create a project at supabase.com.
2. SQL editor → run `supabase/schema.sql`, then `supabase/seed.sql` (demo store "Osu Threads").
3. Replace `REPLACE_WITH_META_PHONE_NUMBER_ID` and the owner number in `owner_numbers` with real values. Write numbers as digits only, with the country code.

### 2. WhatsApp Cloud API (Meta)
1. developers.facebook.com → Create app (Business) → add **WhatsApp**.
2. Add and verify the store's business number, then copy its **Phone number ID** into `tenants.wa_phone_number_id`.
3. Business Settings → System User → generate a permanent token (`whatsapp_business_messaging`, `whatsapp_business_management`) → `WHATSAPP_TOKEN`.
4. App settings → Basic → App secret → `WHATSAPP_APP_SECRET`.
5. After deploying: Webhook URL `https://YOUR-DOMAIN/api/whatsapp`, verify token = `WHATSAPP_VERIFY_TOKEN`, then subscribe to **messages**.
6. Optional, so order confirmations reach customers who never messaged you: WhatsApp Manager → Message templates → create a **Utility** template, e.g. named `order_update`, body `Hi {{1}}, your {{2}} order {{3}} is {{4}}. Details: {{5}}`. Once Meta approves it, set `WA_ORDER_TEMPLATE=order_update` (and `WA_TEMPLATE_LANG` if it isn't `en`). Without it, a confirmation only sends automatically to customers who messaged the shop in the last 24 hours; the admin's "Tell customer" button always works from your own WhatsApp.

### 3. Anthropic
Create an API key at console.anthropic.com → `ANTHROPIC_API_KEY`. **Turn on web search** for your organisation in the Console, because official brand matching needs it. Web search is billed per search on top of normal usage, and each match uses up to 3 searches.

### 4. Run it
```bash
npm install
npm run dev                  # no .env.local yet → demo store at http://localhost:3000/originalz
cp .env.example .env.local   # fill in values (incl. SESSION_SECRET) to go live
npm run create-admin -- --role superadmin --email you@example.com --name "Joshua" --phone 233XXXXXXXXX --store originalz
npm run create-admin -- --role owner --store originalz --email owner@example.com --name "Owner" --phone 233XXXXXXXXX
```
Then log in at `/admin`. Only the first login needs the command; after that, owners add people in **Team**.

Roles:
- **superadmin** (you, the platform): everything in every store, plus `/platform` (create stores, plan basic/pro, pause a store, brand-photo mode) and permanent delete. Gets a WhatsApp alert for each change in any store. `--store` is optional (it's just the default store).
- **owner**: everything in their own store: Assistant, Orders, Products (add/edit form), Types, Homepage, Settings (details, hours, banner), Team (logins + WhatsApp editor numbers).
- **staff**: Products and Orders only.

Tabs: **Assistant** works like the WhatsApp chat; **Products** has an add/edit form (colours, sizes, photos), one-tap sold-out / feature / remove, and a Removed list to put items back; **Types** adds, renames, hides and orders product types; **Homepage** shows, hides and reorders sections; **Settings** has store details, opening hours and "change my password"; **Activity** lists every change with undo. A paused store's site is offline and its owner/staff can't log in.

### 5. Deploy
Push to GitHub → import into Vercel → add the env vars → deploy → set `PUBLIC_SITE_URL`.

### 6. Test from the owner's phone
1. `help`
2. Send a photo of a sneaker with the caption *"Adidas Samba OG, white/black, sizes 40-45, 950, original"*.
3. You'll get the item link. With official media on, you'll also get the adidas.com image → reply `yes`.
4. `Samba is now 900`, then `undo`.
5. From another phone (plan `pro`): *"do you have Sambas in size 42?"*, then *"send me a picture"*, then order.

---

## Tips for owners (put these in your onboarding message)
- **Several photos of one item:** send them as one album and put the caption on **one** photo. If any photo misses the item, text *"add these photos to Samba"* straight after sending them.
- Photos wait **30 minutes** for details, so they can send photos first and type the details after.
- Say **"original"** only for genuine items. Leave it out for thrift or unbranded pieces.
- If the official match is wrong, reply **"no"** and paste the right link from the brand's site.

## Adding a new client (about 15 minutes)
1. Insert a `tenants` row: slug, name, tagline, address, `theme_color`, `delivery_info`, `official_media_mode`, plan.
2. Add the owner (and a manager if needed) to `owner_numbers`.
3. Register their WhatsApp number in Meta and save the Phone number ID on the tenant.
4. Optional custom domain: add it in Vercel and to `DOMAIN_MAP`.
5. The owner starts sending photos; there's no data entry for you.

## Running costs (check current prices)
- **Vercel / Supabase:** free tiers cover the first few stores. Paid plans are about US$20–25/month each when you grow. Product photos use Supabase Storage.
- **Claude:** a fraction of a US cent per message, plus web-search fees for official matches. That's a one-off cost per item.
- **WhatsApp:** replies within 24h of a customer's or owner's last message are free-form. Messages the business starts (e.g. an order alert to an owner who hasn't messaged in 24h) need a **pre-approved template** at Meta's per-message rate. Check Meta's Ghana pricing.

## Suggested packaging
| Plan | Includes |
|---|---|
| **Basic** | Store website + add/edit items by WhatsApp photos + official brand links/images + undo/history |
| **Pro** | Everything in Basic + AI shopping assistant on WhatsApp **and** website chat + order requests |

## Files
```
app/[slug]/page.tsx          storefront: categories, product grid, hours, chat bubble
app/[slug]/p/[id]/page.tsx   product page: photos (labelled), sizes, Order on WhatsApp, View on brand site
app/api/whatsapp/route.ts    webhook: photo uploads, owner vs customer routing, undo/history/help
app/api/chat/route.ts        website chat endpoint (Pro)
components/ChatWidget.tsx    chat bubble
lib/ownerTools.ts            the FIXED list of owner edit actions + official match approval
lib/customerTools.ts         search, product details, send photo, order requests
lib/officialMedia.ts         brand-site-only search + og:image reading
lib/brands.ts                brand → official domains (add more here)
lib/changes.ts               change log, undo, history
lib/validate.ts              input checks
lib/ai.ts                    Claude tool loop + conversation memory
lib/whatsapp.ts              send text/image, media download, signature check
supabase/schema.sql          tables, RLS, storage bucket
supabase/seed.sql            demo store
middleware.ts                custom domain → store
```

## Ideas for later
- Stock counts per size (decrement when an order is confirmed).
- Paystack or Mobile Money payment links in order confirmations.
- WhatsApp templates for order alerts outside the 24-hour window.
- "Post to Instagram" when a new item is added.
- A small admin dashboard for onboarding stores without SQL.
