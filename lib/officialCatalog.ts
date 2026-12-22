/**
 * Originalz catalogue: real adidas products with their colourways and official product
 * images (hotlinked from assets.adidas.com, labelled "Official adidas image").
 * Used by lib/demo.ts, supabase/seed.sql and scripts/replace-catalog.mjs.
 * Current stock list: Decathlon Ghana, December 2026. Codes read off the tags or matched by
 * photo, then checked on adidas's sites. The earlier demo catalogue is in git history.
 * Each variant line: "CODE|Colour|img path img path ...|sizes in stock" (paths relative to IMG_BASE,
 * or full https URLs for official photos kept in our own storage).
 * Sizes are only the ones seen on tags/shelves; empty = not known yet (no size picker shown).
 */
export const IMG_BASE = "https://assets.adidas.com/images/w_800,f_auto,q_auto/";

import type { Audience } from "./audience";

export type RawProduct = {
  name: string;
  aud: Audience; // as labelled by adidas
  cat: string;
  price: number;
  was: number | null;
  featured?: boolean;
  desc: string;
  sizes: string; // all sizes across colours, comma separated (may be empty)
  v: string[];
  site?: string | null; // adidas site the item was checked on (default DEFAULT_SITE); null = no official page
};

const DEFAULT_SITE = "adidas.com.ph";

/** Official product page for a colourway, built from its image file name (Galaxy_6_Shoes_Blue_IE8151_01 → /galaxy-6-shoes/IE8151.html). */
export function officialLinkFor(code: string, imagePath: string, site: string | null = DEFAULT_SITE): { url: string | null; source: string | null } {
  if (!site) return { url: null, source: null };
  const parts = (imagePath.split("/").pop() ?? "").split("_");
  const i = parts.indexOf(code);
  const slug = i > 1 ? parts.slice(0, i - 1).join("-").toLowerCase() : "";
  return { url: slug ? `https://www.${site}/${slug}/${code}.html` : `https://www.${site}`, source: site };
}

/** "38,40" → ["38","40"]; "" → []. */
export const splitSizes = (s: string | undefined): string[] => (s ? s.split(",") : []);

/** Colourways in the shape stored in products.variants. */
export function officialVariants(r: RawProduct) {
  return r.v.map((line) => {
    const [code, color, imgs, sizes] = line.split("|");
    return { id: code, code, color, images: imgs.split(" ").map((p) => ({ url: p.startsWith("https://") ? p : IMG_BASE + p, official: true })), sizes: splitSizes(sizes), in_stock: true };
  });
}

export const RAW_PRODUCTS: RawProduct[] = [
  {
    name: "Samba LT", aud: "unisex", cat: "Sneakers", price: 800, was: null, featured: true, sizes: "",
    desc: "The Samba with a fold-over tongue, white 3-Stripes and a gum sole. Message us for the sizes we have.",
    v: [
      "IG2010|Core Black / Cloud White / Gold Metallic|89b5a4057d0b44248d5a2e8f551ac343_9366/Samba_LT_Shoes_Black_IG2010_01_standard.jpg 2a9941daf84f4d6c983cbfa045d4069e_9366/Samba_LT_Shoes_Black_IG2010_02_standard_hover.jpg 84c6faa06ae44babb44524c1aa257ea1_9366/Samba_LT_Shoes_Black_IG2010_03_standard.jpg 0bdd777ac63b435dafe04e5af4161e8f_9366/Samba_LT_Shoes_Black_IG2010_04_standard.jpg|",
    ],
  },
  {
    name: "Samba LT Cream", aud: "women", cat: "Sneakers", price: 1150, was: null, featured: true, sizes: "",
    desc: "The Samba LT in cream leather with dark metallic stripes, a fold-over tongue and a gum sole. Message us for the sizes we have.",
    v: [
      "JP6143|Cream White / Core Black / Gum|a3a55479f1244119b5a24be3a0d821a8_9366/Samba_Lt_Shoes_White_JP6143_01_00_standard.jpg 91b39821966e429881742b3a9ace7f71_9366/Samba_Lt_Shoes_White_JP6143_02_standard.jpg 440a76fd49d64df38e071a1636aa8439_9366/Samba_Lt_Shoes_White_JP6143_03_standard_hover.jpg 10a17bbdcc3c4fae8874d4f970098bed_9366/Samba_Lt_Shoes_White_JP6143_04_standard.jpg|",
    ],
  },
  {
    name: "Adizero Evo SL Junior", aud: "kids", cat: "Running", price: 1150, was: null, featured: true, sizes: "37 1/3,38 2/3,39 1/3",
    desc: "The junior version of the lightweight Adizero Evo SL running shoe.",
    v: [
      "KK1247|Core Black / Cloud White / Carbon|5a37cee419b44ab9918372601ef4918c_9366/Adizero_EVO_SL_Junior_Shoes_Black_KK1247_01_00_standard.jpg ce98a6a6bde84b7c9dedad437457ad03_9366/Adizero_EVO_SL_Junior_Shoes_Black_KK1247_02_standard_hover_hover.jpg 2056dfecd0a54eb08c744e93f0b0e6fb_9366/Adizero_EVO_SL_Junior_Shoes_Black_KK1247_03_standard.jpg f9a38d2777b346da9c4449141002bf73_9366/Adizero_EVO_SL_Junior_Shoes_Black_KK1247_04_standard.jpg|37 1/3,38 2/3,39 1/3",
    ],
  },
  {
    name: "Anthony Edwards 2 Junior", aud: "kids", cat: "Basketball", price: 850, was: null, featured: true, sizes: "36 2/3,37 1/3,38",
    desc: "Anthony Edwards' second signature basketball shoe, in junior sizes.",
    v: [
      "JQ2052|Cloud White / Core Black / Dusky Ink|b5f120f975294e8d87b12147271e80ff_9366/ANTHONY_EDWARDS_2_J_Shoes_White_JQ2052_01_00_standard.jpg 1aa9f916f2a14022a6e28eb2b77b57f2_9366/ANTHONY_EDWARDS_2_J_Shoes_White_JQ2052_02_standard.jpg 8045ce2e548446dfb933230d1830b6d3_9366/ANTHONY_EDWARDS_2_J_Shoes_White_JQ2052_03_standard.jpg 852d0e394197439fa5e7ef15f95ec4a1_9366/ANTHONY_EDWARDS_2_J_Shoes_White_JQ2052_04_standard.jpg|36 2/3,37 1/3,38",
    ],
  },
  {
    name: "adidas Initiation", aud: "unisex", cat: "Basketball", price: 750, was: null, featured: true, sizes: "38,38 2/3,40,43 1/3,44 2/3",
    desc: "Basketball shoe with Dreamstrike cushioning and a rubber outsole.",
    v: [
      "JQ6861|Lucid Lemon / Core Black / Lucid Aquamarine|7171b458eaef4e359ddb6a12a9521047_9366/Adidas_Initiation_Shoes_Green_JQ6861_01_00_standard.jpg cc73604662d14c71b3de2741d5e5a188_9366/Adidas_Initiation_Shoes_Green_JQ6861_02_standard_hover.jpg 1fb2e49e93b1444fbc8d4453ac979f3d_9366/Adidas_Initiation_Shoes_Green_JQ6861_03_standard.jpg 0554f26c75fe4089b07e00f34a699676_9366/Adidas_Initiation_Shoes_Green_JQ6861_04_standard.jpg|38,38 2/3,40,43 1/3,44 2/3",
    ],
  },
  {
    name: "adidas Initiation Junior", aud: "kids", cat: "Basketball", price: 550, was: null, sizes: "", site: "adidas.com.au",
    desc: "Junior basketball shoe in white with a black heel. Message us for the sizes we have.",
    v: [
      "JR9765|Cloud White / Core Black / Cloud White|9291acc58b20404890cd66555b591dbe_9366/adidas_Initiation_J_Kids_White_JR9765_01_00_standard.jpg 8c4fd4c21c734c9ba08b894c367917f0_9366/adidas_Initiation_J_Kids_White_JR9765_02_standard.jpg a345008eaa4d4d449f7ff0f208bd3e8a_9366/adidas_Initiation_J_Kids_White_JR9765_03_standard.jpg 6da98e52c37a46f9b38b58aedb371c5c_9366/adidas_Initiation_J_Kids_White_JR9765_04_standard.jpg|",
    ],
  },
  {
    name: "Ultrarun 5", aud: "women", cat: "Running", price: 950, was: null, sizes: "",
    desc: "Everyday running shoe in all black. Message us for the sizes we have.",
    v: [
      "IH2637|Core Black / Core Black / Cloud White|c99ea425d0484c0c9bca3d451d9e1579_9366/Ultrarun_5_W_Running_Shoes_Black_IH2637_HM1.jpg 3a2bd8edd677442ebefdf04a883b517d_9366/Ultrarun_5_W_Running_Shoes_Black_IH2637_HM3_hover.jpg 9d488a60be8449f69f90209e886a86a3_9366/Ultrarun_5_W_Running_Shoes_Black_IH2637_HM4.jpg 872b8f30a88e4951b3cc43c48a517716_9366/Ultrarun_5_W_Running_Shoes_Black_IH2637_HM5.jpg|",
    ],
  },
  {
    name: "Ultimashow 2.0", aud: "women", cat: "Running", price: 850, was: null, sizes: "",
    desc: "Running-style shoe with a mesh upper, in all white. Message us for the sizes we have.",
    v: [
      "IE8903|Cloud White / Cloud White / Grey Two|c6e07b890c864f7488591c5549b24ea8_9366/Ultimashow_2.0_Shoes_White_IE8903_01_standard.jpg 8618ed4986ee488bb3e5410f0e418b75_9366/Ultimashow_2.0_Shoes_White_IE8903_02_standard_hover.jpg 94c00c80dfc74772a494230abd92bbc2_9366/Ultimashow_2.0_Shoes_White_IE8903_03_standard.jpg 4eaef8a1f8694b31a4e7d5f13bf3e688_9366/Ultimashow_2.0_Shoes_White_IE8903_04_standard.jpg|",
    ],
  },
  {
    name: "Ultimashow 2.0 Kids", aud: "kids", cat: "Running", price: 600, was: null, sizes: "38",
    desc: "Running-inspired kids' shoe with Cloudfoam cushioning.",
    v: [
      "JH6101|Cloud White / Cloud White / Core Black|8cf1947cf296428b946a150a7ec04d5e_9366/Ultimashow_2.0_Shoes_Kids_White_JH6101_01_00_standard.jpg 48f8eaeda4444389a4c6896227a4682b_9366/Ultimashow_2.0_Shoes_Kids_White_JH6101_02_standard_hover.jpg 7e697e4a34884ddc9fe05ed766fc26c9_9366/Ultimashow_2.0_Shoes_Kids_White_JH6101_03_standard.jpg b20a499fec4e4ec589ac13bc3544afe0_9366/Ultimashow_2.0_Shoes_Kids_White_JH6101_04_standard.jpg|38",
    ],
  },
  {
    name: "Duramo RC2 Men", aud: "men", cat: "Running", price: 950, was: null, sizes: "40 2/3,42,42 2/3,43 1/3,44,44 2/3",
    desc: "Lightweight running shoe with a Lightmotion midsole.",
    v: [
      "JS4429|Core Black / Cloud White / Halo Silver|bab7f3cc865c4ad396b285228fb5e2a6_9366/Duramo_RC2_Running_Shoes_Black_JS4429_01_00_standard.jpg b2cc3c8acb4c46f290ccd5f5f069a815_9366/Duramo_RC2_Running_Shoes_Black_JS4429_02_standard_hover.jpg ce745351f04a4a188088384b47307088_9366/Duramo_RC2_Running_Shoes_Black_JS4429_03_standard.jpg 2c70f8a8fa5744b498b0831ba1db04d3_9366/Duramo_RC2_Running_Shoes_Black_JS4429_04_standard.jpg|42,42 2/3,43 1/3,44,44 2/3",
      "JQ8077|Dark Blue / Cloud White / Halo Silver|adb80b10c83e4cc7b00534ace5acedb9_9366/Duramo_RC2_Running_Shoes_Blue_JQ8077_HM1.jpg 7e3cc43cad4848b9b52bff1d5fcdcb7b_9366/Duramo_RC2_Running_Shoes_Blue_JQ8077_HM3_hover.jpg 7ca0ed3d1925468399cd117dd67385b2_9366/Duramo_RC2_Running_Shoes_Blue_JQ8077_HM4.jpg 8b4272a2f4594e5c92bb522a31f9b6f7_9366/Duramo_RC2_Running_Shoes_Blue_JQ8077_HM5.jpg|40 2/3,42 2/3,44 2/3",
    ],
  },
  {
    name: "Duramo RC2 Men Purple Tint", aud: "men", cat: "Running", price: 700, was: null, sizes: "41 1/3,43 1/3,44,44 2/3,46",
    desc: "The Duramo RC2 running shoe in lavender with purple stripes.",
    v: [
      "KI3165|Purple Tint / Solar Purple / Frozen Purple|734fb22e75fb4d66a56d3b03c0622783_9366/DURAMO_RC2_Running_Shoes_Purple_KI3165_01_00_standard.jpg c0b5b01f1b6546439209c0899da349f4_9366/DURAMO_RC2_Running_Shoes_Purple_KI3165_02_standard_hover.jpg 7da29a5f7e2342fdac800a77f954ebe8_9366/DURAMO_RC2_Running_Shoes_Purple_KI3165_HM51.jpg 3220a02f8b6440e3a6e8b35692fdeaa5_9366/DURAMO_RC2_Running_Shoes_Purple_KI3165_03_standard.jpg|41 1/3,43 1/3,44,44 2/3,46",
    ],
  },
  {
    name: "Duramo RC2 Women", aud: "women", cat: "Running", price: 700, was: null, sizes: "38 2/3,40",
    desc: "Lightweight women's running shoe with a Lightmotion midsole.",
    v: [
      "JR3236|Cloud White / Grey Five / Halo Silver|6d9dfb4c416d409e8fd31e16a249440d_9366/Duramo_RC2_Running_Shoes_White_JR3236_HM1.jpg 06a3d54608a8465382bde5c04ed3a596_9366/Duramo_RC2_Running_Shoes_White_JR3236_HM3_hover.jpg c0037d99238d4ac2b1b0e58d91ed9c54_9366/Duramo_RC2_Running_Shoes_White_JR3236_HM4.jpg f665c16209b6432db2efaa518e9ad978_9366/Duramo_RC2_Running_Shoes_White_JR3236_HM5.jpg|40",
      "JS4435|Core Black / Cloud White / Halo Silver|f575cfa1db914d1eb4b33eb7f2350f6e_9366/Duramo_RC2_Running_Shoes_Black_JS4435_01_00_standard.jpg c3c718fd6c7e44c1a5c5df66855023dc_9366/Duramo_RC2_Running_Shoes_Black_JS4435_02_standard_hover.jpg fbd2f175d0464de299100aafce6b56cc_9366/Duramo_RC2_Running_Shoes_Black_JS4435_03_standard.jpg f36aa2af88434547a0104aad37209009_9366/Duramo_RC2_Running_Shoes_Black_JS4435_04_standard_hover.jpg|38 2/3",
    ],
  },
  {
    name: "Questar 3", aud: "women", cat: "Running", price: 700, was: null, sizes: "39 1/3", site: "adidas.com.au",
    desc: "Women's running shoe for everyday miles.",
    v: [
      "ID8738|Core Black / Cloud White / Carbon|f038103f5381430cadb459e2dd798e66_9366/Questar_3_Running_Shoes_Black_ID8738_01_standard.jpg 18402e6362d04855b977515eacb1513f_9366/Questar_3_Running_Shoes_Black_ID8738_02_standard_hover.jpg 585aa31e4de747fcb093b1666c9bccd1_9366/Questar_3_Running_Shoes_Black_ID8738_03_standard.jpg e4af8c9d01fe492aae0fedb5fc87726c_9366/Questar_3_Running_Shoes_Black_ID8738_04_standard.jpg|39 1/3",
    ],
  },
  {
    name: "Galaxy 7", aud: "women", cat: "Running", price: 500, was: null, sizes: "36 2/3,37 1/3",
    desc: "Women's running shoe in white with mint and lime.",
    v: [
      "JQ2610|Cloud White / Halo Mint / Lime Burst|971c9340493b49be9b3c2eb07800eaf8_9366/Galaxy_7_Running_Shoes_White_JQ2610_HM1.jpg 7e4780f343a34765964b86dc6439bf9f_9366/Galaxy_7_Running_Shoes_White_JQ2610_HM3_hover.jpg b1647139dc9247bd99e37d6e42ce2c80_9366/Galaxy_7_Running_Shoes_White_JQ2610_HM4.jpg 5b554a7cd66d486e9a9ab60a13d15af1_9366/Galaxy_7_Running_Shoes_White_JQ2610_HM5.jpg|36 2/3,37 1/3",
    ],
  },
  {
    name: "Galaxy 6", aud: "women", cat: "Running", price: 550, was: null, sizes: "",
    desc: "Easy women's running shoe for the gym, the road and every day. Message us for the sizes we have.",
    v: [
      "IE8151|Halo Blue / Putty Mauve / Wonder Blue|8ab193ab551d45368175877f9446559e_9366/Galaxy_6_Shoes_Blue_IE8151_01_standard.jpg 48280f2e72de40ed852daa7dd5df4d0e_9366/Galaxy_6_Shoes_Blue_IE8151_02_standard_hover.jpg 4078a544e5344ffbb3fbcfdf88855ff0_9366/Galaxy_6_Shoes_Blue_IE8151_03_standard.jpg 8f8e071b85444e518f96bb9e223d5231_9366/Galaxy_6_Shoes_Blue_IE8151_04_standard.jpg|",
      "IE8149|Core Black / Bliss Pink / Carbon|ff764573656942faaa438f95014016d2_9366/Galaxy_6_Shoes_Black_IE8149_01_standard.jpg b26af45ab2ff41aa953f86069d48ba43_9366/Galaxy_6_Shoes_Black_IE8149_02_standard_hover.jpg 71cfce27eae64aecbd20eebab22b6aa5_9366/Galaxy_6_Shoes_Black_IE8149_03_standard.jpg 5812a0bd49f442f8abb1695647b8a0b1_9366/Galaxy_6_Shoes_Black_IE8149_04_standard.jpg|",
    ],
  },
  {
    name: "Response Runner 2", aud: "unisex", cat: "Running", price: 500, was: null, sizes: "",
    desc: "Running shoe in white with silver stripes. Message us for the sizes we have.",
    v: [
      "KJ1738|Cloud White / Silver Metallic / Halo Silver|80feba1946074641bf529cce9797c333_9366/RESPONSE_RUNNER_2_Shoes_White_KJ1738_HM1.jpg 0a4a068fb08947b797d13c33c48befcc_9366/RESPONSE_RUNNER_2_Shoes_White_KJ1738_HM3_hover.jpg 1af1d3beedfd44e287ec206c97094b40_9366/RESPONSE_RUNNER_2_Shoes_White_KJ1738_HM4.jpg 8e40390212844feb91ec197aab5fa5cb_9366/RESPONSE_RUNNER_2_Shoes_White_KJ1738_HM5.jpg|",
    ],
  },
  {
    name: "Runfalcon 5 Kids", aud: "kids", cat: "Running", price: 450, was: null, sizes: "36",
    desc: "Kids' running shoe with a textile upper and Cloudfoam midsole.",
    v: [
      "JP9388|Alumina / Dusky Petrol / Dusky Orange|c78e6712a9c3452e9b6bd86f19324213_9366/Runfalcon_5_Shoes_Beige_JP9388_01_00_standard.jpg 9d08b4f972714ddca1ce88e3448defb2_9366/Runfalcon_5_Shoes_Beige_JP9388_02_standard_hover.jpg 590463580bae4580ab1e31c17e5312fc_9366/Runfalcon_5_Shoes_Beige_JP9388_03_standard.jpg 672e7fff4603407894ef761ad6896380_9366/Runfalcon_5_Shoes_Beige_JP9388_04_standard.jpg|36",
    ],
  },
  {
    name: "Tensaur Run Kids", aud: "kids", cat: "Running", price: 500, was: null, sizes: "",
    desc: "Kids' running shoe with easy hook-and-loop straps. Message us for the sizes we have.",
    v: [
      "GZ3434|Core Black / Core White / Grey Two|a67b00d80e72438b9102ad7801157cf7_9366/Tensaur_Run_Shoes_Black_GZ3434_01_standard.jpg 240c7c1fff83489a8d789354bdacf205_9366/Tensaur_Run_Shoes_Black_GZ3434_01_01_hover_standard.jpg b40b2a4556944f61964cad78012d9b41_9366/Tensaur_Run_Shoes_Black_GZ3434_02_standard_hover.jpg 44ca1d7d063e48109e93ad7801158e81_9366/Tensaur_Run_Shoes_Black_GZ3434_03_standard.jpg|",
      "IG1236|Semi Lucid Blue / Spark / Blue Burst|e266263a84e349939f33a6a81ba48b67_9366/Tensaur_Run_Shoes_Blue_IG1236_01_standard.jpg 531978e5b4974c1c9d5bec5e9e3d3a3f_9366/Tensaur_Run_Shoes_Blue_IG1236_02_standard_hover.jpg cde2cdbd5d864ab0904418791f5b4f86_9366/Tensaur_Run_Shoes_Blue_IG1236_03_standard.jpg b505eb071a6243ff8b64842178860d9d_9366/Tensaur_Run_Shoes_Blue_IG1236_04_standard.jpg|",
    ],
  },
  {
    name: "Grand Court Base 3.0", aud: "women", cat: "Sneakers", price: 600, was: null, sizes: "39 1/3",
    desc: "Clean court sneaker with metallic 3-Stripes.",
    v: [
      "HQ0092|Cloud White / Magic Grey Met / Cloud White|81eea675c94b4f619dd09eea53640bf3_9366/GRAND_COURT_BASE_3.0_Shoes_White_HQ0092_HM1.jpg 41c3da97540b457fb534d5f4f1699a0f_9366/GRAND_COURT_BASE_3.0_Shoes_White_HQ0092_HM3_hover.jpg f6ba8f96391c49f0b4c76f7931b07ff8_9366/GRAND_COURT_BASE_3.0_Shoes_White_HQ0092_HM4.jpg 83c33d75ec884856972c2a1517a08a75_9366/GRAND_COURT_BASE_3.0_Shoes_White_HQ0092_HM5.jpg|39 1/3",
    ],
  },
  {
    name: "Breaknet Sleek Kids", aud: "kids", cat: "Sneakers", price: 800, was: null, sizes: "",
    desc: "Slim court-style sneaker in junior sizes. Message us for the sizes we have.",
    v: [
      "JQ3054|Preloved Violet / Blue Spark Met. / Powder Plum|f66f2d675a094bb9b5517f23eb0c2133_9366/Breaknet_Sleek_Shoes_Kids_Purple_JQ3054_01_00_standard.jpg 273af97a388042ec9a401e852e8f6f5d_9366/Breaknet_Sleek_Shoes_Kids_Purple_JQ3054_02_standard_hover.jpg ac88362a73d24097b264f148a5e81bb2_9366/Breaknet_Sleek_Shoes_Kids_Purple_JQ3054_03_standard.jpg 00b8061881a44336ad7bbc3b80c3c6a7_9366/Breaknet_Sleek_Shoes_Kids_Purple_JQ3054_04_standard.jpg|",
    ],
  },
  {
    name: "Advantage Base 2.0 Junior", aud: "kids", cat: "Sneakers", price: 600, was: null, sizes: "",
    desc: "Lace-up white court sneaker with perforated 3-Stripes. Message us for the sizes we have.",
    v: [
      "IH8123|Cloud White / Cloud White / Core Black|3bd563c449354c298c75e76dfe225002_9366/Advantage_Base_2.0_Shoes_White_IH8123_01_standard.jpg 637f7cf476824c57ac52255b985b0459_9366/Advantage_Base_2.0_Shoes_White_IH8123_02_standard_hover.jpg 6f9c733d2d40472f95ba7f1d9255cd2b_9366/Advantage_Base_2.0_Shoes_White_IH8123_03_standard.jpg 1d068266e353481e93166af0ccf60f31_9366/Advantage_Base_2.0_Shoes_White_IH8123_04_standard.jpg|",
    ],
  },
  {
    name: "Advantage Base 2.0 Kids", aud: "kids", cat: "Sneakers", price: 500, was: null, sizes: "30.5,31,32,33",
    desc: "White court sneaker with easy hook-and-loop straps.",
    v: [
      "IE9019|Cloud White / Cloud White / Green|7db9005eaf8b43f9955fd14b920da6ce_9366/Advantage_Base_2.0_Shoes_Kids_White_IE9019_HM1.jpg a06b9effa272401dbfd0ef4bd010c3a2_9366/Advantage_Base_2.0_Shoes_Kids_White_IE9019_HM3_hover.jpg e86593941d4640bd87e10f899f1551bd_9366/Advantage_Base_2.0_Shoes_Kids_White_IE9019_HM4.jpg a5edca24d7b741f2bd2fc3a459c16602_9366/Advantage_Base_2.0_Shoes_Kids_White_IE9019_HM5.jpg|30.5,32",
      "ID1305|Cloud White / Bliss Pink / Core Black|d61ea14178d44d79a2bff52c334a11c2_9366/Advantage_Base_2.0_Shoes_Kids_White_ID1305_HM1.jpg 9ce527139e8d40599521fec802d9f6b0_9366/Advantage_Base_2.0_Shoes_Kids_White_ID1305_HM3_hover.jpg a81336c7d25848b2bf7631f26b904596_9366/Advantage_Base_2.0_Shoes_Kids_White_ID1305_HM4.jpg 6c0809190da54ce7aef12d79c6873c2f_9366/Advantage_Base_2.0_Shoes_Kids_White_ID1305_HM5.jpg|31,33",
    ],
  },
  {
    name: "VL Court 3.0 Kids", aud: "kids", cat: "Sneakers", price: 500, was: null, sizes: "33", site: "adidas.com.au",
    desc: "Low court sneaker in silver with a gum-coloured sole.",
    v: [
      "IH3945|Silver Metallic / Core Black / Light Solid Grey|68e237f7f6ee4221a490bf43a9e87530_9366/VL_Court_3.0_Shoes_Silver_IH3945_HM1.jpg 002c9e94a0a04866ba1b11adb638f4b8_9366/VL_Court_3.0_Shoes_Silver_IH3945_HM3_hover.jpg 21a102619d604e18b5bb410d7dda55c7_9366/VL_Court_3.0_Shoes_Silver_IH3945_HM4.jpg 8ca4fd07fba74a8b94abe505c8492f33_9366/VL_Court_3.0_Shoes_Silver_IH3945_HM5.jpg|33",
    ],
  },
  {
    name: "Adilette Shower Slides", aud: "unisex", cat: "Slides", price: 250, was: null, sizes: "37",
    desc: "Lightweight slides for the shower, the pool and home.",
    v: [
      "JS3566|Core Black / Cloud White / Core Black|56a01a18eeb544e7ac89b2286542fdfc_9366/Adilette_Shower_Slides_Black_JS3566_01_00_standard.jpg 5a7826a39c9c40df822289ce365724af_9366/Adilette_Shower_Slides_Black_JS3566_02_standard_hover.jpg 58935148278b43a1bf7521d0fb849013_9366/Adilette_Shower_Slides_Black_JS3566_03_standard.jpg e7e36ffd789a4816b33d40c93e6e4139_9366/Adilette_Shower_Slides_Black_JS3566_04_standard.jpg|37",
      "IH9042|Ice Purple / Ice Gold Met. / Ice Gold Met.|9407de8f42424ab8ab7935907d193fcd_9366/Adilette_Shower_Slides_Purple_IH9042_01_00_standard.jpg e79756e5608144d28d623a1b28d07750_9366/Adilette_Shower_Slides_Purple_IH9042_02_standard_hover.jpg 7c46e5538cf8412aa19996acbce691db_9366/Adilette_Shower_Slides_Purple_IH9042_03_standard.jpg 7d99edaaf2a9430b9eecd92803ce08b0_9366/Adilette_Shower_Slides_Purple_IH9042_04_standard.jpg|37",
    ],
  },
  {
    name: "Adilette Aqua Slides Gold", aud: "unisex", cat: "Slides", price: 350, was: null, sizes: "",
    desc: "Quick-drying slides with gold 3-Stripes. Message us for the sizes we have.",
    v: [
      "EG1758|Core Black / Gold Metallic / Core Black|61fe3434be124b81ad49ab0600c31d43_9366/Adilette_Aqua_Slides_Black_EG1758_01_standard.jpg 253818adc0fa4adca190ab0600c333e8_9366/Adilette_Aqua_Slides_Black_EG1758_02_standard_hover.jpg a5e01ee7f64248c4bb7cab0600c33f32_9366/Adilette_Aqua_Slides_Black_EG1758_03_standard.jpg 36c0c72757dd48cc9b04ab0600c34aab_9366/Adilette_Aqua_Slides_Black_EG1758_04_standard.jpg|",
    ],
  },
  {
    name: "Adilette Aqua Slides Junior", aud: "kids", cat: "Slides", price: 350, was: null, sizes: "31",
    desc: "Quick-drying kids' slides with white 3-Stripes.",
    v: [
      "F35556|Core Black / Cloud White / Core Black|e26494878fa84d29bca2a993018139b5_9366/Adilette_Aqua_Slides_Kids_Black_F35556_01_standard.jpg 81986164989946cb99d9a99301815170_9366/Adilette_Aqua_Slides_Kids_Black_F35556_02_standard_hover.jpg 41b90884d928486a9fb5a99301815ec1_9366/Adilette_Aqua_Slides_Kids_Black_F35556_03_standard.jpg 2ae68160a0c842399e64a99301816ba8_9366/Adilette_Aqua_Slides_Kids_Black_F35556_04_standard.jpg|31",
    ],
  },
  {
    name: "Lightshift Slides", aud: "unisex", cat: "Slides", price: 650, was: null, sizes: "39",
    desc: "Moulded one-colour slides in off white.",
    v: [
      "HQ2425|Off White / Off White / Off White|2cf9fef4445b4d2383a89ef0cf279b1d_9366/LIGHTSHIFT_SLIDES_White_HQ2425_01_00_standard.jpg 908032eb3e14432b8a196a5b261d4140_9366/LIGHTSHIFT_SLIDES_White_HQ2425_02_standard_hover.jpg 3e343d836ea04b9c9f6aa1208f5839a3_9366/LIGHTSHIFT_SLIDES_White_HQ2425_03_standard.jpg 58e846d882ec43968095dba3c194e1a3_9366/LIGHTSHIFT_SLIDES_White_HQ2425_04_standard.jpg|39",
    ],
  },
  {
    name: "Seasonals Animal Set Kids", aud: "kids", cat: "Tracksuits", price: 400, was: null, sizes: "6-7Y", site: "adidas.com.au",
    desc: "T-shirt and leggings set with leopard-print details.",
    v: [
      "KB6989|White / Wonder Sage / Charcoal|552c794f3f854ad68e56eb62bd90258e_9366/SEASONALS_ANIMAL_SET_White_KB6989_01_laydown.jpg 0a636d55db044f47a0e65a05b495f67e_9366/SEASONALS_ANIMAL_SET_White_KB6989_21_model.jpg 5c1af2a2dafc40bfbc271c699cb91afb_9366/SEASONALS_ANIMAL_SET_White_KB6989_23_hover_model.jpg e9b34961257b44bca93bd4cc0f482ecb_9366/SEASONALS_ANIMAL_SET_White_KB6989_25_model.jpg|6-7Y",
    ],
  },
  {
    name: "Essentials Tee Kids", aud: "kids", cat: "T-shirts", price: 250, was: null, sizes: "7-8Y", site: "adidas.com.au",
    desc: "Kids' T-shirt with a small logo on the chest.",
    v: [
      "JC9775|Royal Blue / Black|07c779653a464e2e85a083438878f186_9366/Essentials_Tee_Kids_Blue_JC9775_01_laydown.jpg 1cd02242bf964725b181be38d6c5eff2_9366/Essentials_Tee_Kids_Blue_JC9775_21_model.jpg 91d8e539e46e44b89f263ef62f9afdf4_9366/Essentials_Tee_Kids_Blue_JC9775_23_hover_model.jpg|7-8Y",
    ],
  },
  {
    name: "Essentials Tee Kids Black", aud: "kids", cat: "T-shirts", price: 250, was: null, sizes: "",
    desc: "Kids' black T-shirt with a small white logo on the chest. Message us for the sizes we have.",
    v: [
      "JC9776|Black / White|43c7c5595af94570a79d1cf1989b9286_9366/Essentials_Tee_Kids_Black_JC9776_01_laydown.jpg dc7becd49be841bf9f99558f662a07b8_9366/Essentials_Tee_Kids_Black_JC9776_21_model.jpg e2c3ddf3521a4def98f2cdb1fb375272_9366/Essentials_Tee_Kids_Black_JC9776_23_hover_model.jpg|",
    ],
  },
  {
    name: "Essentials 3-Stripes Woven Pants Kids", aud: "kids", cat: "Pants", price: 500, was: null, sizes: "7-8Y",
    desc: "Kids' woven pants with 3-Stripes down the legs.",
    v: [
      "HR6334|Black / White|827781f821094bf298ecaf500106b54b_9366/Essentials_3-Stripes_Woven_Pants_Black_HR6334_01_laydown.jpg c2789de5fa2f4f298891af500106b9a2_9366/Essentials_3-Stripes_Woven_Pants_Black_HR6334_02_laydown_hover.jpg 13c593f8db904cc0b6cbaf500106c262_9366/Essentials_3-Stripes_Woven_Pants_Black_HR6334_41_detail.jpg 305e8038459d467ca969af500106c8a2_9366/Essentials_3-Stripes_Woven_Pants_Black_HR6334_42_detail.jpg|7-8Y",
    ],
  },
  {
    name: "Essentials 3-Stripes Cotton Tights Kids", aud: "kids", cat: "Pants", price: 350, was: null, sizes: "7-8Y", site: "adidas.co.in",
    desc: "Kids' cotton tights with 3-Stripes down the legs.",
    v: [
      "IC3623|Black / White|5224ad59ae234808bf89af0200eb2162_9366/Essentials_3-Stripes_Cotton_Tights_Black_IC3623_01_laydown.jpg 9531a862eac04e7b96d3af0200eb25fc_9366/Essentials_3-Stripes_Cotton_Tights_Black_IC3623_02_laydown_hover.jpg 500995a4512345f6b4e5af0200eb30b3_9366/Essentials_3-Stripes_Cotton_Tights_Black_IC3623_41_detail.jpg 81e7f0de511e4fbe95a1af0200eb3a1e_9366/Essentials_3-Stripes_Cotton_Tights_Black_IC3623_42_detail.jpg|7-8Y",
    ],
  },
  {
    name: "Essentials Biker Shorts Kids", aud: "kids", cat: "Shorts", price: 180, was: null, sizes: "7-8Y", site: "adidas.com.au",
    desc: "Kids' biker shorts with 3-Stripes down the sides.",
    v: [
      "JF3677|Black / White|5a0f6830930c4cc2984a807dd17737cc_9366/Essentials_Biker_Shorts_Kids_Black_JF3677_01_laydown.jpg|7-8Y",
    ],
  },
  {
    name: "Train Essentials Shorts Kids", aud: "kids", cat: "Shorts", price: 300, was: null, sizes: "7-8Y", site: "adidas.com.au",
    desc: "Regular-fit kids' training shorts with a small logo.",
    v: [
      "JC7676|Grey Five / White|efe7d705395046e3963b9720035536da_9366/Train_Essentials_Logo_Regular_Fit_Shorts_Kids_Grey_JC7676_01_laydown.jpg|7-8Y",
    ],
  },
  {
    name: "Manchester United 25/26 Home Shorts Kids", aud: "kids", cat: "Shorts", price: 350, was: null, sizes: "7-8Y",
    desc: "Manchester United home shorts from the 25/26 season, in kids' sizes.",
    v: [
      "JP3017|White|f18697728a54484d981ffb2d697aae97_9366/Manchester_United_25-26_Home_Shorts_White_JP3017_21_model.jpg e4dc3396e28d48139868eb5c9669c470_9366/Manchester_United_25-26_Home_Shorts_White_JP3017_23_hover_model.jpg|7-8Y",
    ],
  },
  {
    name: "F50 Shorts Kids", aud: "kids", cat: "Shorts", price: 200, was: null, sizes: "7-8Y",
    desc: "Kids' F50 football shorts in AEROREADY fabric.",
    v: [
      "JY7897|Black / Beam Orange|1a8d522cea664cd7ae6da240f9602746_9366/F50_Shorts_Kids_Black_JY7897_21_model.jpg 68af8fb37b774ff6a3d908d4273c7aa7_9366/F50_Shorts_Kids_Black_JY7897_23_hover_model.jpg 14af83d889b24b86a7a702893271652e_9366/F50_Shorts_Kids_Black_JY7897_25_model.jpg|7-8Y",
    ],
  },
  {
    name: "Boldblock Tracksuit", aud: "women", cat: "Tracksuits", price: 850, was: null, sizes: "L", site: null,
    desc: "Women's hooded full-zip jacket and matching pants in soft pink, blue and lilac colour blocks.",
    v: [
      "IJ8759|Wonder Quartz / Wonder Blue / Wonder Beige|https://euwlrhahseiocxlcmbkn.supabase.co/storage/v1/object/public/products/25ec7421-085b-448f-9a26-7a48fd648987/boldblock-ij8759-2.jpg https://euwlrhahseiocxlcmbkn.supabase.co/storage/v1/object/public/products/25ec7421-085b-448f-9a26-7a48fd648987/boldblock-ij8759-1.jpg https://euwlrhahseiocxlcmbkn.supabase.co/storage/v1/object/public/products/25ec7421-085b-448f-9a26-7a48fd648987/boldblock-ij8759-3.jpg https://euwlrhahseiocxlcmbkn.supabase.co/storage/v1/object/public/products/25ec7421-085b-448f-9a26-7a48fd648987/boldblock-ij8759-4.jpg|L",
    ],
  },
  {
    name: "Adilette Shower Logo Slides Kids", aud: "kids", cat: "Slides", price: 250, was: null, sizes: "", site: "adidas.com.au",
    desc: "Kids' slides with a big adidas logo on the strap. Message us for the sizes we have.",
    v: [
      "JS2520|Dark Blue / Cloud White / Royal Blue|d215c2d3db894be7bb5f1c0f41019c0f_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Blue_JS2520_01_00_standard.jpg 4c7ac8b6e3474a9597f301ef14a1d47d_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Blue_JS2520_02_standard_hover.jpg 74b5acef9e484a3887516db4beb4f27b_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Blue_JS2520_03_standard.jpg 490df23a54d449efb682e56729633e89_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Blue_JS2520_04_standard.jpg|",
      "JS2522|Bliss Pink / Cloud White / Clear Pink|7504c6da6fa54ae5acfb12e7805e6f80_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Pink_JS2522_01_00_standard.jpg 603c95cd167b4d239d2844a593628ce7_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Pink_JS2522_02_standard_hover.jpg b5d17f605b234f268cea39c4d5f850b7_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Pink_JS2522_03_standard.jpg d118a95f55ca4dbfadbc1a8926c02a86_9366/ADILETTE_SHOWER_LOGO_SANDALS_KIDS_Pink_JS2522_04_standard.jpg|",
    ],
  },
  {
    name: "Adilette Aqua Slides Women", aud: "women", cat: "Slides", price: 350, was: null, sizes: "", site: "adidas.com.au",
    desc: "Quick-drying white slides with rose 3-Stripes. Message us for the sizes we have.",
    v: [
      "GZ5237|Cloud White / Rose Tone / Cloud White|624f66c7d5e54da6930dad1700c41390_9366/Adilette_Aqua_Slides_White_GZ5237_01_standard.jpg 2f595bd2bb93424882f2ad1700c42389_9366/Adilette_Aqua_Slides_White_GZ5237_02_standard_hover.jpg 7bcac646bd4344e6a3c5ad1700c42a89_9366/Adilette_Aqua_Slides_White_GZ5237_03_standard.jpg 0b72fc80bc094519b804ad1700c4321e_9366/Adilette_Aqua_Slides_White_GZ5237_04_standard.jpg|",
    ],
  },
];
