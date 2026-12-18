/**
 * Originalz demo catalogue: real adidas products with their colourways and official
 * product images (hotlinked from assets.adidas.com, labelled "Official adidas image").
 * Used by lib/demo.ts and to generate supabase/seed.sql. Prices are placeholder GH₵.
 * Each variant line: "CODE|Colour|img path img path ..." (paths relative to IMG_BASE).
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
  sizes: string; // full size range, comma separated
  v: string[];
  uk?: boolean; // names and images from adidas.co.uk (else adidas.nl)
};

/** Official product page for a colourway, built from its image file name (Barreda_Schoenen_Beige_JR1319_01 → /barreda-schoenen/JR1319.html). */
export function officialLinkFor(code: string, imagePath: string, uk?: boolean): { url: string; source: string } {
  const host = uk ? "www.adidas.co.uk" : "www.adidas.nl";
  const parts = (imagePath.split("/").pop() ?? "").split("_");
  const i = parts.indexOf(code);
  const slug = i > 1 ? parts.slice(0, i - 1).join("-").toLowerCase() : "";
  return { url: slug ? `https://${host}/${slug}/${code}.html` : `https://${host}`, source: host.replace("www.", "") };
}

const SHOE = "38,38 2/3,39 1/3,40,40 2/3,41 1/3,42,42 2/3,43 1/3,44,44 2/3,45 1/3,46";
const SHOE_SMALL = "36,36 2/3,37 1/3,38,38 2/3,39 1/3,40";
const SHOE_44 = "38,38 2/3,39 1/3,40,40 2/3,41 1/3,42,42 2/3,43 1/3,44";
const TOP = "XS,S,M,L,XL,2XL";

export const RAW_PRODUCTS: RawProduct[] = [
  {
    name: "Samba OG", aud: "unisex", cat: "Sneakers", price: 1550, was: 1800, featured: true, sizes: SHOE,
    desc: "The terrace classic: soft leather upper, suede T-toe overlay and a grippy gum sole. Goes with everything.",
    v: [
      "B75806|Cloud White / Core Black / Clear Granite|3bbecbdf584e40398446a8bf0117cf62_9366/Samba_OG_Schoenen_Wit_B75806_01_00_standard.jpg ec595635a2994adea094a8bf0117ef1a_9366/Samba_OG_Schoenen_Wit_B75806_02_standard_hover.jpg 97cd0902ae2e402b895aa8bf0117f98f_9366/Samba_OG_Schoenen_Wit_B75806_03_standard.jpg b067d21288bc43ec8298a8bf01180400_9366/Samba_OG_Schoenen_Wit_B75806_04_standard.jpg",
      "B75807|Core Black / Cloud White / Gum|4c70105150234ac4b948a8bf01187e0c_9366/Samba_OG_Schoenen_Zwart_B75807_01_standard.jpg 309a0c8f53dd45d3a3bea8bf0118aa6b_9366/Samba_OG_Schoenen_Zwart_B75807_02_standard_hover.jpg a3ffa88f92a74c6d9979a8bf0118b9d0_9366/Samba_OG_Schoenen_Zwart_B75807_03_standard_hover.jpg a766df52607e42858ddba8bf0118c6cb_9366/Samba_OG_Schoenen_Zwart_B75807_04_standard.jpg",
      "ID1481|Brown / Putty Grey / Gold Metallic|e705950e3c3f409f9f284459b7d31b1f_9366/Samba_OG_Schoenen_Bruin_ID1481_01_standard.jpg 907b554d98d64e379b15cd93159671d2_9366/Samba_OG_Schoenen_Bruin_ID1481_01_01_hover_standard.jpg e163b74e67604be6a2178c90d1920162_9366/Samba_OG_Schoenen_Bruin_ID1481_02_standard_hover.jpg 43a252c68d13432a9456c6c34f6dfc62_9366/Samba_OG_Schoenen_Bruin_ID1481_03_standard.jpg",
      "IG1024|White / Green / Gum|a34f007a106043afb2f3afab00e997ee_9366/Samba_OG_Schoenen_Wit_IG1024_01_standard.jpg aa8968648a604bb3971dafab00e9b6ec_9366/Samba_OG_Schoenen_Wit_IG1024_02_standard_hover.jpg 0b1625fff556400da1e8afab00e9c10c_9366/Samba_OG_Schoenen_Wit_IG1024_03_standard.jpg 2c356338d0574fb88774afab00e9c870_9366/Samba_OG_Schoenen_Wit_IG1024_04_standard.jpg",
    ],
  },
  {
    name: "Barreda", aud: "unisex", cat: "Sneakers", price: 950, was: null, featured: true, sizes: SHOE,
    desc: "Low-profile retro trainer with a suede upper, contrast 3-Stripes and a gum-toned sole. New this season.",
    v: [
      "JR1319|Alumina / Better Scarlet / Wonder Beige|f5227f6b24004c08a9b153ceb9c583a7_9366/Barreda_Schoenen_Beige_JR1319_01_00_standard.jpg 7602ee1d282941d1b51a77e8c68f9624_9366/Barreda_Schoenen_Beige_JR1319_02_standard_hover.jpg 157394b264044a248872f1f29f13825c_9366/Barreda_Schoenen_Beige_JR1319_03_standard.jpg 7b7a1044eefc46ab877773ae22500af7_9366/Barreda_Schoenen_Beige_JR1319_04_standard.jpg",
      "JP5930|Bright Royal / Core White / Royal Blue|d2fd770d323f49b5a6cadf6d2c7697ca_9366/Barreda_Schoenen_Blauw_JP5930_01_00_standard.jpg e579d78ee1d6440593902de0fbeaaf55_9366/Barreda_Schoenen_Blauw_JP5930_02_standard_hover.jpg 5e18e0e1b95d45c1b011b71a61627cc6_9366/Barreda_Schoenen_Blauw_JP5930_03_standard.jpg 71af5d862213485fbd7022da80823eb5_9366/Barreda_Schoenen_Blauw_JP5930_04_standard.jpg",
      "JP7098|Preloved Ruby / Off White / Collegiate Green|bcb7389e6c8848c0a5bf4ed2f3f104b2_9366/Barreda_Schoenen_Rood_JP7098_01_00_standard.jpg 9ca139a3141048b6b15abe55d12bbda1_9366/Barreda_Schoenen_Rood_JP7098_02_standard_hover.jpg 8f1a9b03a9b946c2acbfb09d9d7ced21_9366/Barreda_Schoenen_Rood_JP7098_03_standard.jpg 7c9d17ea44924a40b5ed6a03c3826e48_9366/Barreda_Schoenen_Rood_JP7098_04_standard.jpg",
      "JR1318|Off White / Preloved Ink / Grey One|b064ab4f54f14b3999cb599c00f4ff72_9366/Barreda_Schoenen_Wit_JR1318_01_00_standard.jpg bbf53f774aa9486483fb0a334d249d20_9366/Barreda_Schoenen_Wit_JR1318_02_standard_hover.jpg c1fbe515cec842e3b92cdb099a9e5def_9366/Barreda_Schoenen_Wit_JR1318_03_standard.jpg 262ce32d9b024e229dc3fb0915d4b43a_9366/Barreda_Schoenen_Wit_JR1318_04_standard.jpg",
    ],
  },
  {
    name: "Barreda Decode Kids", aud: "kids", cat: "Sneakers", price: 800, was: 950, sizes: SHOE_SMALL,
    desc: "The Barreda reworked for big kids, with a slimmer last and bold colour blocking. EU 36–40.",
    v: [
      "JP6728|Shadow Navy / Core White / Better Scarlet|3b3d8be97cd54bf9860ba3c514d86506_9366/Barreda_Decode_Schoenen_Blauw_JP6728_01_00_standard.jpg 558b91f8def044fe8a64aad50378f5b4_9366/Barreda_Decode_Schoenen_Blauw_JP6728_02_standard_hover.jpg a25f4a9e3e0f4107b73e30fc55fc914b_9366/Barreda_Decode_Schoenen_Blauw_JP6728_03_standard.jpg 40976113af3147aba3d534b7a73dc173_9366/Barreda_Decode_Schoenen_Blauw_JP6728_04_standard.jpg",
      "JP6726|Lucid Aquamarine / Off White / Collegiate Gold|6c423775c52d4e389444667987246154_9366/Barreda_Decode_Schoenen_Blauw_JP6726_HM1.jpg 58edc793582f402480488eb952bdfa32_9366/Barreda_Decode_Schoenen_Blauw_JP6726_HM3_hover.jpg 7b0b5569edf74feea7b0d1e3f97500bc_9366/Barreda_Decode_Schoenen_Blauw_JP6726_HM4.jpg 08e7963ff6b347eaba978cd6e65e9f5d_9366/Barreda_Decode_Schoenen_Blauw_JP6726_HM5.jpg",
      "JP6729|Off White / Collegiate Navy / Collegiate Green|6f92b048899f4b4691b89c427d105315_9366/Barreda_Decode_Schoenen_Wit_JP6729_HM1.jpg 2478d7f7dae545bea4f8474ae0d647f1_9366/Barreda_Decode_Schoenen_Wit_JP6729_HM3_hover.jpg cacb5710ad0f4794b935e6cdba13001d_9366/Barreda_Decode_Schoenen_Wit_JP6729_HM4.jpg 58970d90185345d791d758acf6739081_9366/Barreda_Decode_Schoenen_Wit_JP6729_HM5.jpg",
      "JR0759|Better Scarlet / Lucid Pink / Gum|ba143af9c57147b7ac8f76aef03c7c1b_9366/Barreda_Decode_Schoenen_Rood_JR0759_HM1.jpg a2510854d074480ab60ebd62656793e1_9366/Barreda_Decode_Schoenen_Rood_JR0759_HM3_hover.jpg baf006ae004b41f2b4dd8d955e72c06d_9366/Barreda_Decode_Schoenen_Rood_JR0759_HM4.jpg 168462e377bf4e359f65fee0b209f871_9366/Barreda_Decode_Schoenen_Rood_JR0759_HM5.jpg",
      "KH8988|Collegiate Green / Cloud White / Lucid Red|0a3cc023d0cc43b09eebea1dd39f5da9_9366/Barreda_Decode_Schoenen_Groen_KH8988_01_00_standard.jpg 6c5a15569f604b4789d99d1e5f0b751b_9366/Barreda_Decode_Schoenen_Groen_KH8988_02_standard_hover.jpg 8471c14b482645e2b9f17178524276c0_9366/Barreda_Decode_Schoenen_Groen_KH8988_03_standard.jpg e6312662fa204c0992dad7dc1c63fa45_9366/Barreda_Decode_Schoenen_Groen_KH8988_04_standard.jpg",
    ],
  },
  {
    name: "Barreda Mundial", aud: "women", cat: "Sneakers", price: 1300, was: null, sizes: SHOE_44,
    desc: "A metallic take on the Barreda with a premium finish that catches the light.",
    v: [
      "HP6922|Silver Metallic / Core White / Iron Metallic|b5543eb8f82b435781283ccfd5e70628_9366/BARREDA_MUNDIAL_SCHOENEN_Zilver_HP6922_01_00_standard.jpg e32062d7e73d44fa80b534ba58b2f241_9366/BARREDA_MUNDIAL_SCHOENEN_Zilver_HP6922_02_standard_hover.jpg b1a13c55abbe4cbd9e9980fae0b7c95b_9366/BARREDA_MUNDIAL_SCHOENEN_Zilver_HP6922_03_standard.jpg 9ec594d7f66042f7afcbf7eed32572af_9366/BARREDA_MUNDIAL_SCHOENEN_Zilver_HP6922_04_standard.jpg",
    ],
  },
  {
    name: "Barreda Mary Jane", aud: "women", cat: "Sneakers", price: 950, was: null, sizes: SHOE_44,
    desc: "The Barreda sole with a Mary Jane strap. Easy on, easy off, hard to miss.",
    v: [
      "LA7350|Cyber Metallic / Khaki Two|7ef1e9ecb5fd4d5e807fd8bc5e364946_9366/BARREDA_MARY_JANE_SCHOENEN_Zilver_LA7350_01_00_standard.jpg 68ddd9bbaf4c430f9caa2b0a42beddce_9366/BARREDA_MARY_JANE_SCHOENEN_Zilver_LA7350_02_standard_hover.jpg 45a7e8bdfa754cfea696b19261ad5bb2_9366/BARREDA_MARY_JANE_SCHOENEN_Zilver_LA7350_03_standard.jpg a724f5fd7e0c4b998de9a8568ebdfe82_9366/BARREDA_MARY_JANE_SCHOENEN_Zilver_LA7350_04_standard.jpg",
    ],
  },
  {
    name: "Gazelle", aud: "unisex", cat: "Sneakers", price: 1450, was: null, sizes: SHOE,
    desc: "Soft suede, slim profile, serrated 3-Stripes. The everyday classic since the 60s.",
    v: [
      "CQ2809|Core Black / Core Black|97f86eede1374615a058a81700a27444_9366/Gazelle_Schoenen_Zwart_CQ2809_01_standard.jpg 979b1355f7da4d3b8cfaa81700a2886b_9366/Gazelle_Schoenen_Zwart_CQ2809_02_standard_hover.jpg 7264595761914cd69c10a81700a291f6_9366/Gazelle_Schoenen_Zwart_CQ2809_03_standard.jpg 8c0418b42af64b3fa078a81700a29a8e_9366/Gazelle_Schoenen_Zwart_CQ2809_04_standard.jpg",
      "B41645|Collegiate Burgundy / Cloud White|340aeb9ac43847fea000a8da0182b561_9366/Gazelle_Schoenen_Bordeaux_B41645_01_standard.jpg ca86a3b0d5d84e0591e1a8da01830e35_9366/Gazelle_Schoenen_Bordeaux_B41645_02_standard_hover.jpg e7ac0e064475430cadd4a8da0181083c_9366/Gazelle_Schoenen_Bordeaux_B41645_03_standard.jpg acf3b1f4a06d4a9d82f9a8da0181fb39_9366/Gazelle_Schoenen_Bordeaux_B41645_04_standard.jpg",
      "BB5476|Core Black / Footwear White|61f87dec481e4512823ea7fb0080ba1a_9366/Gazelle_Schoenen_Zwart_BB5476_01_standard.jpg b94b0e16ce1343f8bc3ca60501799631_9366/Gazelle_Schoenen_Zwart_BB5476_02_standard_hover.jpg 8eaa5605d5294d348fd8a60501798ba0_9366/Gazelle_Schoenen_Zwart_BB5476_03_standard.jpg de4fe345315746039934a7fb0080deaa_9366/Gazelle_Schoenen_Zwart_BB5476_04_standard.jpg",
      "BB5478|Collegiate Navy / White / Gold Metallic|698e41ae0196408eb16aa7fb008046ad_9366/Gazelle_Schoenen_Blauw_BB5478_01_standard.jpg a3194492f1844b5e882aa606009923c3_9366/Gazelle_Schoenen_Blauw_BB5478_02_standard_hover.jpg f1aa6a30d7a9456a9066a60600eb686e_9366/Gazelle_Schoenen_Blauw_BB5478_03_standard.jpg 16ca2b2e70424aa19f78a7fb00806c19_9366/Gazelle_Schoenen_Blauw_BB5478_04_standard.jpg",
    ],
  },
  {
    name: "Campus 00s", aud: "unisex", cat: "Sneakers", price: 1600, was: 1850, sizes: SHOE,
    desc: "Chunky skate-inspired suede with a thick rubber sole and fat laces.",
    v: [
      "HQ8708|Core Black / Cloud White / Off White|4659ee058ba34bd2a5d0af500104c17d_9366/Campus_00s_Schoenen_Zwart_HQ8708_01_standard.jpg 506681c25cee4ece9a6aaf500104dbb2_9366/Campus_00s_Schoenen_Zwart_HQ8708_02_standard_hover.jpg fde30f9f78b14fb8a9fbaf500104e57b_9366/Campus_00s_Schoenen_Zwart_HQ8708_03_standard.jpg a93a651339a34d269115af500104f641_9366/Campus_00s_Schoenen_Zwart_HQ8708_04_standard.jpg",
      "HQ8707|Grey Three / Cloud White / Off White|ce738cbe5342421996feaf5001044964_9366/Campus_00s_Schoenen_Grijs_HQ8707_01_standard.jpg a7bce0fa52894d5cb8b8908b283401f9_9366/Campus_00s_Schoenen_Grijs_HQ8707_01_01_hover_standard.jpg 91f02f6240904feab069af500104656b_9366/Campus_00s_Schoenen_Grijs_HQ8707_02_standard_hover.jpg f13fea67749e4f0a935aaf5001046ea7_9366/Campus_00s_Schoenen_Grijs_HQ8707_03_standard.jpg",
      "ID1435|Wonder White / Cloud White / Gum|a1dc2d071ab5483bb1ece0ec7a7bd574_9366/Campus_00s_Schoenen_Wit_ID1435_01_00_standard.jpg 2ea0c0d54fa14cc4a2c3f29145315efe_9366/Campus_00s_Schoenen_Wit_ID1435_02_standard.jpg 55c52f66efb44bf7b0e7c67dd97e4b73_9366/Campus_00s_Schoenen_Wit_ID1435_03_standard.jpg 616c613c8d96451a850be3d2dec1eec0_9366/Campus_00s_Schoenen_Wit_ID1435_04_standard.jpg",
      "JR8163|Night Indigo / Cloud White / Off White|48e784d28ae44c6189fdc008cf99a8f8_9366/Campus_00s_Schoenen_Blauw_JR8163_01_00_standard.jpg 45cd3b87a30a46e98dded65eb48e11ce_9366/Campus_00s_Schoenen_Blauw_JR8163_02_standard.jpg f3a15f7d4b284908b5898e824d1b98e1_9366/Campus_00s_Schoenen_Blauw_JR8163_03_standard.jpg 1a7a1a2ce3cc480d941859fc11410fa3_9366/Campus_00s_Schoenen_Blauw_JR8163_04_standard.jpg",
    ],
  },
  {
    name: "Superstar II", aud: "unisex", cat: "Sneakers", price: 1500, was: null, sizes: SHOE,
    desc: "Leather upper with the iconic rubber shell toe. Hip-hop royalty since the 80s.",
    v: [
      "IH8659|Cloud White / Core Black|5643ea9848e94c1da869fd176bd19128_9366/Superstar_II_Schoenen_Wit_IH8659_01_standard.jpg 6a57f20797824055b52e39de67322cda_9366/Superstar_II_Schoenen_Wit_IH8659_02_standard_hover.jpg c54e56d691cf4f3b982490a2ff603dc4_9366/Superstar_II_Schoenen_Wit_IH8659_03_standard.jpg 9817183346704f8f9c55b52dc9b71929_9366/Superstar_II_Schoenen_Wit_IH8659_04_standard.jpg",
      "HQ5666|Cloud White / Core Black / Bliss Blue|e3c2914056154859a114bdfe2040c583_9366/SUPERSTAR_SCHOENEN_Wit_HQ5666_01_00_standard.jpg cf23c671863347a5b26fcb23e0b98979_9366/SUPERSTAR_SCHOENEN_Wit_HQ5666_02_standard_hover.jpg 1cb0ba8116d94a9c8223aa6d1805fa8d_9366/SUPERSTAR_SCHOENEN_Wit_HQ5666_03_standard.jpg cdc1b4b663c543a0930da276cefb21ac_9366/SUPERSTAR_SCHOENEN_Wit_HQ5666_04_standard.jpg",
      "HQ5667|Core Black / Cloud White / Grey Five|713e39a959fc4ddb8d551c36e7b56a32_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5667_01_00_standard.jpg f78cd03498c9489d863dae732e3d97bc_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5667_02_standard_hover.jpg 730bb06a9c6c49d3a97c01f3c08d309c_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5667_03_standard.jpg 903e5bc443cd41bc9db8a962c1aba8aa_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5667_04_standard.jpg",
      "HQ5668|Core Black / Clear Pink / Cloud White|b6dda6758280494bad93494666cef8fd_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5668_01_00_standard.jpg 0c25012d87d84bd385346df57a235b13_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5668_02_standard_hover.jpg d29753275f7f43878ff368e007eee9b5_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5668_03_standard.jpg 4aea3c49ab2c4717b8cb1226e3186548_9366/SUPERSTAR_SCHOENEN_Zwart_HQ5668_04_standard.jpg",
    ],
  },
  {
    name: "Stan Smith", aud: "unisex", cat: "Sneakers", price: 1350, was: 1500, sizes: SHOE,
    desc: "Clean white leather tennis shoe with perforated 3-Stripes and a coloured heel tab.",
    v: [
      "M20324|Footwear White / Green|69721f2e7c934d909168a80e00818569_9366/Stan_Smith_Schoenen_Wit_M20324_01_standard.jpg 7bc16c0933f849a1bbeba3470047af60_9366/Stan_Smith_Schoenen_Wit_M20324_02_standard_hover.jpg 8279e1e982284860b38da3470047ab6d_9366/Stan_Smith_Schoenen_Wit_M20324_03_standard.jpg eb638fce8b4f4678b40aa80e00818f3a_9366/Stan_Smith_Schoenen_Wit_M20324_04_standard.jpg",
      "M20325|Core White / Dark Blue|4edaa6d5b65a40d19f20a7fa00ea641f_9366/Stan_Smith_Schoenen_Wit_M20325_01_standard.jpg 032883d31557442c8275a347004753a4_9366/Stan_Smith_Schoenen_Wit_M20325_02_standard_hover.jpg d4dff87f03d84a4c92dca34700474f79_9366/Stan_Smith_Schoenen_Wit_M20325_03_standard.jpg 9484876cdcb94b17a496a7fa00ea6ee9_9366/Stan_Smith_Schoenen_Wit_M20325_06_standard.jpg",
      "M20327|Core Black / Core Black|db6794325813405b9743a8903ea54c69_9366/Stan_Smith_Schoenen_Zwart_M20327_01_standard.jpg 2818ee3fe37a421c984e8104e22674dc_9366/Stan_Smith_Schoenen_Zwart_M20327_02_standard_hover.jpg 5a645ffb179c4de299b616fcbb118ccd_9366/Stan_Smith_Schoenen_Zwart_M20327_03_standard.jpg 7faa9c361e454697b23717a2bbcb6c85_9366/Stan_Smith_Schoenen_Zwart_M20327_04_standard.jpg",
    ],
  },
  {
    name: "Handball Spezial", aud: "unisex", cat: "Sneakers", price: 1450, was: null, sizes: SHOE,
    desc: "Suede indoor classic with a gum sole and a low, slim shape.",
    v: [
      "IF6490|Earth Strata / Off White / Gum|cbf96f70d8b54fb7a91c22b8d5edd07d_9366/Handball_Spezial_Schoenen_Bruin_IF6490_01_00_standard.jpg 9654833e92604212ad0b4326fa44bd2d_9366/Handball_Spezial_Schoenen_Bruin_IF6490_01_01_hover_standard.jpg 9a05d34afc24474b8065b6c828d176a1_9366/Handball_Spezial_Schoenen_Bruin_IF6490_02_standard.jpg 697bfbcc50224d32b2a8c071533c6176_9366/Handball_Spezial_Schoenen_Bruin_IF6490_03_standard.jpg",
      "IF6562|Alumina / Core Black / Cloud White|caa08574a1fc456c8021219bd1edad5a_9366/Handball_Spezial_Schoenen_Beige_IF6562_01_standard.jpg 5b8df30e3d7548d5837befee57b6b09f_9366/Handball_Spezial_Schoenen_Beige_IF6562_02_standard_hover.jpg 20a3214510574528938dcfdcadcc9add_9366/Handball_Spezial_Schoenen_Beige_IF6562_03_standard.jpg 12b883c4521c4c259b7002e0fcdcc80e_9366/Handball_Spezial_Schoenen_Beige_IF6562_04_standard.jpg",
      "IH1501|Crystal Linen / Pink Spark / Wonder White|33e658af93604d60bd28d4b412759711_9366/HANDBALL_SPEZIAL_SCHOENEN_Beige_IH1501_01_00_standard.jpg 548a059488024363bcfa76cd40003f41_9366/HANDBALL_SPEZIAL_SCHOENEN_Beige_IH1501_02_standard_hover.jpg 6d419e21861f4d32af6ee28660c19b51_9366/HANDBALL_SPEZIAL_SCHOENEN_Beige_IH1501_03_standard.jpg cd6780e676aa4745ab36157abfb75df8_9366/HANDBALL_SPEZIAL_SCHOENEN_Beige_IH1501_04_standard.jpg",
      "JP8726|Maroon / Cream White / Gold Metallic|69dbe54ddf704926ac7332e60a95c6bc_9366/Handball_Spezial_Schoenen_Bordeaux_JP8726_01_00_standard.jpg dc39de4990ea402cbddb8055eac5a1e7_9366/Handball_Spezial_Schoenen_Bordeaux_JP8726_01_01_hover_standard.jpg 44bcf1f0ff8e4c8a8416b4b20f5b2414_9366/Handball_Spezial_Schoenen_Bordeaux_JP8726_02_standard_hover.jpg b96cf23807bf496e8e9e7ca7af32e1e2_9366/Handball_Spezial_Schoenen_Bordeaux_JP8726_03_standard.jpg",
    ],
  },
  {
    name: "Glenburn", aud: "unisex", cat: "Sneakers", price: 1050, was: 1250, sizes: SHOE,
    desc: "Laid-back suede trainer with a gum outsole and a soft, padded collar.",
    v: [
      "HP4188|Dark Brown / Chalk White / Gum|a4d7b51223a746e0947d964ae1dbebe9_9366/Glenburn_Schoenen_Bruin_HP4188_01_00_standard.jpg 4f08f3e36f1f4995b894dc1cf601982f_9366/Glenburn_Schoenen_Bruin_HP4188_02_standard_hover.jpg 1c31780cfe5043d29c8391753d657cd2_9366/Glenburn_Schoenen_Bruin_HP4188_03_standard.jpg 29b0f33b518545778ce9b2f389810b93_9366/Glenburn_Schoenen_Bruin_HP4188_04_standard.jpg",
      "HP4187|Utility Yellow / Core Black / Gum|d6865bc7fa9249e4900cfe09ce493efe_9366/Glenburn_Schoenen_Geel_HP4187_01_00_standard.jpg eaab0b316071450c9fbf8fc83b3e3d19_9366/Glenburn_Schoenen_Geel_HP4187_02_standard_hover.jpg 10c816b7107948488b091a605cea66ce_9366/Glenburn_Schoenen_Geel_HP4187_03_standard.jpg 3640f31004294a1ea921c86cc08de02f_9366/Glenburn_Schoenen_Geel_HP4187_04_standard.jpg",
      "HP4213|Chalk White / Grey Five / Gum|c0c6b9d2c91f4003ae1cdcd85dbdac57_9366/Glenburn_Schoenen_Wit_HP4213_01_00_standard.jpg ce2ddef56b2a4c2daa7de946a9b92e34_9366/Glenburn_Schoenen_Wit_HP4213_02_standard_hover.jpg 127b495fa2a7483d9d38841745754eef_9366/Glenburn_Schoenen_Wit_HP4213_03_standard.jpg d3e5a6ce360b4df3a6280bdb79b64a70_9366/Glenburn_Schoenen_Wit_HP4213_04_standard.jpg",
      "HP4214|Collegiate Green / Dual Violet / Gum|9035795cf1f4465e9cf9cb5cf71c337d_9366/Glenburn_Schoenen_Groen_HP4214_01_00_standard.jpg c1b086423b9a4be3973c456d7b75dbb2_9366/Glenburn_Schoenen_Groen_HP4214_02_standard_hover.jpg 3c99cd0873f244a5a1a1db6d06fce25f_9366/Glenburn_Schoenen_Groen_HP4214_03_standard.jpg cb8b16774d1d45b7b8e0cb81ccf3b835_9366/Glenburn_Schoenen_Groen_HP4214_04_standard.jpg",
    ],
  },
  {
    name: "Ultraboost 5", aud: "men", cat: "Running", price: 2400, was: 2800, sizes: SHOE,
    desc: "Light, springy Boost cushioning with a sock-like knit upper for long runs and long days.",
    v: [
      "JQ6656|Off White / Energy Ink|b59f5f00ad7c4e4c864dc63375f7ccc6_9366/Ultraboost_5_Schoenen_Wit_JQ6656_01_00_standard.jpg 5a8ec962c9124b07857e04459298e79f_9366/Ultraboost_5_Schoenen_Wit_JQ6656_02_standard_hover.jpg 23a4c03e24ba4e468f939bbbd01c09a4_9366/Ultraboost_5_Schoenen_Wit_JQ6656_03_standard.jpg f76c4e72e7ad4429b32a96aad301f9cf_9366/Ultraboost_5_Schoenen_Wit_JQ6656_04_standard.jpg",
      "ID8812|Core Black / Core Black|18b849b78a54483fa2eb89781cd2053d_9366/Ultraboost_5_Schoenen_Zwart_ID8812_HM1.jpg eef3c12bdae04785a92cc59d0841cf34_9366/Ultraboost_5_Schoenen_Zwart_ID8812_HM3_hover.jpg c4b2287dc3a94eebab20a4f941df91b0_9366/Ultraboost_5_Schoenen_Zwart_ID8812_HM4.jpg df89bd11277a4d05b6e4a48d51f60327_9366/Ultraboost_5_Schoenen_Zwart_ID8812_HM5.jpg",
    ],
  },
  {
    name: "Adilette Aqua Slides", aud: "unisex", cat: "Slides", price: 350, was: null, sizes: "38,39,40 1/2,42,43,44 1/2,46",
    desc: "Quick-drying slides for the pool, the gym and the house.",
    v: [
      "F35543|Core Black / Cloud White|cb1316406e584892bdb3a991001bd46d_9366/adilette_Aqua_Badslippers_Zwart_F35543_01_standard.jpg 9edc23a7c049468daeb1a991001bfbcf_9366/adilette_Aqua_Badslippers_Zwart_F35543_02_standard_hover.jpg 869b2d8988a1476797cba991001c0f5f_9366/adilette_Aqua_Badslippers_Zwart_F35543_03_standard.jpg 961870fff7584bab8672a991001c22dc_9366/adilette_Aqua_Badslippers_Zwart_F35543_04_standard.jpg",
      "EF1730|Cloud White / Platinum Metallic|7a7020df0ec24acfa00fabfe00cab88b_9366/adilette_Aqua_Badslippers_Wit_EF1730_01_standard.jpg 6fa614d380464571b97fabfe00fc28ce_9366/adilette_Aqua_Badslippers_Wit_EF1730_02_standard_hover.jpg 173cdcaa25894fe6b243abfe00cac749_9366/adilette_Aqua_Badslippers_Wit_EF1730_03_standard.jpg d7d6a3202aef4ca7a895abfe00cace36_9366/adilette_Aqua_Badslippers_Wit_EF1730_04_standard.jpg",
      "F35539|Cloud White / Core Black|d7b3f89831c24619920ca9b4016580b7_9366/adilette_Aqua_Badslippers_Wit_F35539_01_standard.jpg c4f4d7f04813447185cfa9b4016597c0_9366/adilette_Aqua_Badslippers_Wit_F35539_02_standard_hover.jpg b14176fe2fed43718a51a9b40165a2c2_9366/adilette_Aqua_Badslippers_Wit_F35539_03_standard.jpg 6359ec2a52ab4b09b1eaa9b40165c7be_9366/adilette_Aqua_Badslippers_Wit_F35539_04_standard.jpg",
    ],
  },
  {
    name: "Predator Club FG/MG Boots", aud: "unisex", cat: "Football boots", price: 950, was: 1150, sizes: SHOE,
    desc: "Grippy textured upper for firm and multi-ground pitches.",
    v: [
      "ID1326|Lucid Red / Cloud White / Core Black|5d2c67b5b0264b77b191ae995e71ed64_9366/Predator_Club_Firm_-_Multi-Ground_Voetbalschoenen_Rood_ID1326_22_model.jpg 0e7c6a33836c46c495f1d1d551b303f1_9366/Predator_Club_Firm_-_Multi-Ground_Voetbalschoenen_Rood_ID1326_01_00_standard_hover.jpg 3115afa71b5d4a6f9a0bb737d460a099_9366/Predator_Club_Firm_-_Multi-Ground_Voetbalschoenen_Rood_ID1326_02_standard.jpg 66d2d64b27ad411bb0b7bb8fbab7add4_9366/Predator_Club_Firm_-_Multi-Ground_Voetbalschoenen_Rood_ID1326_03_standard.jpg",
      "IH2111|Cloud White / Solar Turbo / Core Black|ea152baeca7a4a588fa57eb8ca051400_9366/Predator_Club_Firm_Ground-Multi_Ground_Voetbalschoenen_Wit_IH2111_22_model.jpg fe38e479ec4b4ff2b9ca3b5b97c551cb_9366/Predator_Club_Firm_Ground-Multi_Ground_Voetbalschoenen_Wit_IH2111_01_00_standard_hover.jpg f624af07c87348cda090b368b958ccea_9366/Predator_Club_Firm_Ground-Multi_Ground_Voetbalschoenen_Wit_IH2111_02_standard_hover.jpg 97f427ec9f514913823e77a4e59e68c9_9366/Predator_Club_Firm_Ground-Multi_Ground_Voetbalschoenen_Wit_IH2111_03_standard.jpg",
      "JH8847|Cloud White / Core Black / Lucid Lemon|5813d4cab9a7437684d694946b6a58fa_9366/Predator_Club_Firm-Multi-Ground_Voetbalschoenen_Wit_JH8847_22_model.jpg 6c6abbc896724896a9b10bb67c148cdf_9366/Predator_Club_Firm-Multi-Ground_Voetbalschoenen_Wit_JH8847_01_00_standard_hover.jpg 65998232e4a0457b856790f4d4c5b7bd_9366/Predator_Club_Firm-Multi-Ground_Voetbalschoenen_Wit_JH8847_02_standard.jpg d63d69950d4041b1bf91a3554d163dc7_9366/Predator_Club_Firm-Multi-Ground_Voetbalschoenen_Wit_JH8847_03_standard.jpg",
    ],
  },
  {
    name: "Firebird Track Top", aud: "men", cat: "Tracksuits", price: 1100, was: null, sizes: TOP,
    desc: "Recycled tricot track jacket with a stand-up collar and contrast 3-Stripes.",
    v: [
      "KD8312|Black|3fda809117df4d83a8cad870a47ea6d9_9366/FIREBIRD_SPORTJACK_Zwart_KD8312_21_model.jpg fa82897444da48ec810ddd2d561b5dce_9366/FIREBIRD_SPORTJACK_Zwart_KD8312_23_hover_model.jpg a93dd8a7a64948b08b13d5875245147c_9366/FIREBIRD_SPORTJACK_Zwart_KD8312_25_model.jpg d4ebebd8edce420f9a1182fec25d15bc_9366/FIREBIRD_SPORTJACK_Zwart_KD8312_01_laydown.jpg",
      "KD8307|Better Scarlet|fd638d90d96d4110b8cb539cb9ca6f0c_9366/FIREBIRD_SPORTJACK_Rood_KD8307_21_model.jpg 6e231f7d088041a1ab17d8093714c540_9366/FIREBIRD_SPORTJACK_Rood_KD8307_23_hover_model.jpg f6c4e2227ad446a8af96d631735630f9_9366/FIREBIRD_SPORTJACK_Rood_KD8307_25_model.jpg 1dadafd2d78345228a6b8b862ebc80ce_9366/FIREBIRD_SPORTJACK_Rood_KD8307_01_laydown_hover.jpg",
      "KD8314|Collegiate Green|2a3721278ccc415c81c1adaaf9e1f2a2_9366/FIREBIRD_SPORTJACK_Groen_KD8314_21_model.jpg 8cbf0802cb60466d8e0d74478bd137cb_9366/FIREBIRD_SPORTJACK_Groen_KD8314_23_hover_model.jpg ea7aa584a8be474283afbb173eac9a8b_9366/FIREBIRD_SPORTJACK_Groen_KD8314_25_model.jpg dad1661811654b85a4b314cb2c93afb7_9366/FIREBIRD_SPORTJACK_Groen_KD8314_01_laydown_hover.jpg",
    ],
  },
  {
    name: "Tiro 24 Training Pants", aud: "women", cat: "Pants", price: 700, was: 850, sizes: TOP,
    desc: "Slim tapered training pants with zip ankles and moisture-absorbing fabric.",
    v: [
      "IJ7660|Black / White|7ab81ffda4274175a81f93180bf7e0db_9366/Tiro_24_Training_Broek_Zwart_IJ7660_21_model.jpg ccb6d25aea4445a2aadf891e15e89c7f_9366/Tiro_24_Training_Broek_Zwart_IJ7660_23_hover_model.jpg f2d6b6b107bc4e05aba684e879c530ec_9366/Tiro_24_Training_Broek_Zwart_IJ7660_25_model.jpg 85f5b442a06b4b5bbcf0cbe5d597fdfe_9366/Tiro_24_Training_Broek_Zwart_IJ7660_01_laydown.jpg",
      "IS1006|Team Navy Blue / White|2e2202d0068f4c7a9380d1c46670624e_9366/Tiro_24_Training_Broek_Blauw_IS1006_01_laydown.jpg",
      "IV7262|Team Mid Grey / White|c612a6127cdf4c2ca66ff17047b4b670_9366/Tiro_24_Training_Broek_Grijs_IV7262_01_laydown.jpg",
    ],
  },
  {
    name: "Trefoil Essentials Hoodie", aud: "men", cat: "Hoodies", price: 850, was: null, sizes: TOP,
    desc: "Loose-fit cotton-blend fleece hoodie with an embroidered Trefoil.",
    v: [
      "KU0097|Team Navy Blue|c2a9ac6bff734011acabee03b8b3da81_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Blauw_KU0097_21_model.jpg 4895a37a785d483a85328cd0c48d8967_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Blauw_KU0097_23_hover_model.jpg 56d6a0eb16f64b15964157977d92ca7b_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Blauw_KU0097_25_model.jpg 448af4467d6d4455b961efc0333e35ad_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Blauw_KU0097_01_laydown.jpg",
      "KS8948|Black|4b0d3a8f1ae2424faa7411c40787d99c_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Zwart_KS8948_21_model.jpg 574579bb98cd4c80a81c0e5c87a2b25c_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Zwart_KS8948_23_hover_model.jpg e3c8bc67d96b4862b8c90356220a63ea_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Zwart_KS8948_25_model.jpg 002c9f8075194243a2f1ba29073e6e08_9366/TREFOIL_ESSENTIALS_LOOSE-FIT_HOODIE_Zwart_KS8948_01_laydown.jpg",
    ],
  },
  {
    name: "Essentials Big Logo T-Shirt", aud: "men", cat: "T-shirts", price: 400, was: null, sizes: "XS,S,M,L,XL,2XL,3XL",
    desc: "Everyday cotton tee with a big Badge of Sport logo.",
    v: [
      "KV5476|Black / White|482ab2c4c29849c5a5ad59d760bc70b6_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Zwart_KV5476_21_model.jpg 32f8a4c362bf493bb1f5c3a2a8d47246_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Zwart_KV5476_23_hover_model.jpg ace17067ab354ba4b4785796674a02a6_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Zwart_KV5476_25_model.jpg 511a8c828d7c4028bc47f73e39da0c53_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Zwart_KV5476_01_laydown.jpg",
      "KW6496|Off White / Collegiate Green|bdb18e4fc53e4f24b2ea156306b09415_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Wit_KW6496_21_model.jpg 44741eda12864e769eabe23970581bf0_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Wit_KW6496_23_hover_model.jpg 4130bd578aab40cfa47e35d718c5bded_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Wit_KW6496_25_model.jpg 1cd3fa14c2e5476d876b91b9a69e8418_9366/Essentials_Big_Logo_Single_shirt_T-shirt_Wit_KW6496_01_laydown.jpg",
    ],
  },
  {
    name: "Arsenal 26/27 Home Jersey", aud: "men", cat: "Jerseys", price: 1200, was: null, sizes: "XS,S,M,L,XL,2XL,3XL",
    desc: "Fan version of the new home shirt with a club crest and moisture-wicking fabric.",
    v: [
      "JZ3168|Better Scarlet|e6528a9d23f348579a16aa05dba72d2b_9366/Arsenal_FC_26-27_Thuisshirt_Rood_JZ3168_21_model.jpg 6e65d778ff194d378a89dbc27f7d9be9_9366/Arsenal_FC_26-27_Thuisshirt_Rood_JZ3168_23_hover_model.jpg 3f5131f4d46d4991ae2b0befeb375d9f_9366/Arsenal_FC_26-27_Thuisshirt_Rood_JZ3168_25_model.jpg 1dd8c4b45da84663b65eaa7d2c27cb08_9366/Arsenal_FC_26-27_Thuisshirt_Rood_JZ3168_01_laydown.jpg",
    ],
  },
  {
    name: "Satin Sprinter Shorts", aud: "women", cat: "Shorts", price: 550, was: null, sizes: "2XS,XS,S,M,L,XL,2XL",
    desc: "Shiny satin sprinter shorts with side 3-Stripes and an elastic waist.",
    v: [
      "KR4226|Black / White|1721245ce3ce493fbc8fbe0327782575_9366/SATIN_3S_SPRINTER_SHORT_Zwart_KR4226_21_model.jpg 27b9bca2057e49b89558f0f35c43a047_9366/SATIN_3S_SPRINTER_SHORT_Zwart_KR4226_23_hover_model.jpg ed9a9ef190cc4425a382f9853b8d9741_9366/SATIN_3S_SPRINTER_SHORT_Zwart_KR4226_25_model.jpg 159dd379e466475ab2b67e10616573dc_9366/SATIN_3S_SPRINTER_SHORT_Zwart_KR4226_01_laydown.jpg",
      "KS9855|Magic Mauve / Night Indigo|2184aa0f7b4c4fb3be4e5a9730dbb73f_9366/SATIN_3S_SPRINTER_SHORT_Paars_KS9855_21_model.jpg 6384c7440d174e0aa4de9eb655870d97_9366/SATIN_3S_SPRINTER_SHORT_Paars_KS9855_23_hover_model.jpg ebd33d6cc25f4cec854bf7ea0f8b7141_9366/SATIN_3S_SPRINTER_SHORT_Paars_KS9855_25_model.jpg ff4e3326dbcc4059ac692118ad333d59_9366/SATIN_3S_SPRINTER_SHORT_Paars_KS9855_01_laydown.jpg",
      "KY0813|Blanch Green / Pulse Mint|1073fb56be71484f89751564b29d7367_9366/SATIN_3S_SPRINTER_SHORT_Groen_KY0813_21_model.jpg 8b185a9fd74d479ca204c858581923b4_9366/SATIN_3S_SPRINTER_SHORT_Groen_KY0813_23_hover_model.jpg d72d7aff45f54011b4e73c2b31058d9a_9366/SATIN_3S_SPRINTER_SHORT_Groen_KY0813_25_model.jpg 2aef0def6639492a95ae411f868f61e4_9366/SATIN_3S_SPRINTER_SHORT_Groen_KY0813_01_laydown.jpg",
    ],
  },
  {
    name: "Linear Embroidery Cap", aud: "unisex", cat: "Caps", price: 300, was: null, sizes: "S/M,M/L,L/XL",
    desc: "Six-panel cotton twill cap with an embroidered linear logo and adjustable strap.",
    v: [
      "KD2109|Black / White|4460cab398a941c1ab5cfa7378fa51bf_9366/Linear_Embroidery_Honkbalpet_Zwart_KD2109_01_00_standard.jpg 67947c3a94b4447c99cdef3ab41c7939_9366/Linear_Embroidery_Honkbalpet_Zwart_KD2109_02_standard_hover.jpg 5b24beae9aaf45449f0402a3273dd974_9366/Linear_Embroidery_Honkbalpet_Zwart_KD2109_41_detail.jpg f24235a36357432eac1859d80faef13a_9366/Linear_Embroidery_Honkbalpet_Zwart_KD2109_42_detail.jpg",
      "KE8262|Crystal Sky / Halo Silver|1a5bcc1ea4914f16900a2462a4088d60_9366/Linear_Embroidery_Honkbalpet_Blauw_KE8262_01_00_standard.jpg 0531de5929fa4bb4b3ad91d5522328d9_9366/Linear_Embroidery_Honkbalpet_Blauw_KE8262_02_standard_hover.jpg ef9d3d0516ff4a0eb8f2737dd3651d82_9366/Linear_Embroidery_Honkbalpet_Blauw_KE8262_41_detail.jpg 98c8a2f7c97141c79e1e5500fea1dd67_9366/Linear_Embroidery_Honkbalpet_Blauw_KE8262_42_detail_hover.jpg",
      "KS4516|Sand Strata / Aurora Coffee|d427af4e838948f886c92445b7cde97a_9366/Linear_Embroidery_Honkbalpet_Beige_KS4516_01_00_standard.jpg 0028574f853f48c4a8df6fe68f0f3f99_9366/Linear_Embroidery_Honkbalpet_Beige_KS4516_02_standard_hover.jpg afc289f78996451ba5ca5a1f72a8ea66_9366/Linear_Embroidery_Honkbalpet_Beige_KS4516_41_detail.jpg df82291224054643892b7c58644eaf31_9366/Linear_Embroidery_Honkbalpet_Beige_KS4516_42_detail.jpg",
    ],
  },
  {
    name: "Linear Duffel Bag Medium", aud: "unisex", cat: "Bags", price: 500, was: null, sizes: "One size",
    desc: "Medium duffel with a roomy main compartment, end pocket and padded shoulder strap.",
    v: [
      "HT4743|Black / White|881a82f568ce4ca38135af2a00a8d72d_9366/Essentials_Linear_Duffeltas_Medium_Zwart_HT4743_01_00_standard.jpg 4c1620c413514fe3ba12af2a00a8def7_9366/Essentials_Linear_Duffeltas_Medium_Zwart_HT4743_02_standard.jpg e6309f7363304c2d9277af2a00a8e8fc_9366/Essentials_Linear_Duffeltas_Medium_Zwart_HT4743_04_standard.jpg e73639f7648f42e6b9dbaf2a00a8f410_9366/Essentials_Linear_Duffeltas_Medium_Zwart_HT4743_05_hover_standard.jpg",
    ],
  },
  {
    name: "Trefoil Cushion Socks (3 pairs)", aud: "unisex", cat: "Socks", price: 200, was: null, sizes: "37-39,40-42,43-45",
    desc: "Three pairs of cushioned crew socks with a ribbed cuff.",
    v: [
      "IJ5616|White|81f8224d7c9c407eac21af720122cfdb_9366/Trefoil_Cushion_Sokken_3_Paar_Wit_IJ5616_01_01_00_standard.jpg",
    ],
  },
  // ----- kids -----
  {
    name: "Superstar II Kids", aud: "kids", cat: "Sneakers", price: 1150, was: null, sizes: "36,36 2/3,37 1/3,38,38 2/3,39 1/3",
    desc: "The shell-toe classic in big-kids sizes. Leather upper, rubber cupsole.",
    v: [
      "JH9977|Core Black / Cloud White|6a76f05ccc5a4c74b4deec03a91b1a41_9366/Superstar_II_Schoenen_Kids_Zwart_JH9977_01_00_standard.jpg bf63ebb2a6eb4e489c8486d311e0a434_9366/Superstar_II_Schoenen_Kids_Zwart_JH9977_02_standard_hover.jpg 88685c4d5d0341b9b3cc65471510b1cc_9366/Superstar_II_Schoenen_Kids_Zwart_JH9977_03_standard.jpg",
      "JH9976|Cloud White / Core Black|395d46ab863f45ba9636e513d91511b4_9366/Superstar_II_Schoenen_Kids_Wit_JH9976_01_00_standard.jpg 6ab2f404d3554194aec6af1d6c96bd88_9366/Superstar_II_Schoenen_Kids_Wit_JH9976_02_standard_hover.jpg 2ed37ea3debe4f3ebf0d85f27f5847ff_9366/Superstar_II_Schoenen_Kids_Wit_JH9976_03_standard.jpg",
      "JH9978|Cloud White / Cloud White|0f595a8bdec24360bd6341f9809d3800_9366/Superstar_II_Schoenen_Kids_Wit_JH9978_01_00_standard.jpg c29841e5a38e4f7383d8cd185b388a47_9366/Superstar_II_Schoenen_Kids_Wit_JH9978_02_standard_hover.jpg 7fe9fc32493f499aa41faded58b77ee7_9366/Superstar_II_Schoenen_Kids_Wit_JH9978_03_standard.jpg",
    ],
  },
  {
    name: "Campus 00s Kids", aud: "kids", cat: "Sneakers", price: 1150, was: 1300, sizes: "36,36 2/3,37 1/3,38,38 2/3,39 1/3,40",
    desc: "Chunky suede Campus in big-kids sizes, with a thick rubber sole.",
    v: [
      "JR6172|Medium Dark Khaki / Off White|ea6e61263fdf4245994a47597fec24e6_9366/Campus_00s_Schoenen_Kids_Groen_JR6172_01_00_standard.jpg 53af97debcd0499eae8feae7f111f8db_9366/Campus_00s_Schoenen_Kids_Groen_JR6172_02_standard_hover.jpg f69c025d2a744f28b6a8a8515ce5f485_9366/Campus_00s_Schoenen_Kids_Groen_JR6172_03_standard.jpg 2d3ad88f09c04bd6a5c2c2bed4c75d48_9366/Campus_00s_Schoenen_Kids_Groen_JR6172_04_standard.jpg",
    ],
  },
  {
    name: "Gazelle Comfort Closure Kids", aud: "kids", cat: "Sneakers", price: 800, was: null, sizes: "20,21,22,23,24,25,26,27",
    desc: "Gazelle for little ones: elastic laces and a hook-and-loop strap, so they can put them on themselves.",
    v: [
      "KZ9093|Glow Purple / Cloud White / Gum|ee93239bc748402fa211d5e1ad0103cc_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Paars_KZ9093_01_00_standard.jpg 45e3e839fe5242518f5a2661cbcefaa6_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Paars_KZ9093_02_standard_hover.jpg 9013fef7999946dcb7d8edd15600beb7_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Paars_KZ9093_03_standard.jpg 8ebc56fa124849dd829766f0511809f9_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Paars_KZ9093_04_standard.jpg",
      "IH0338|Core Black / Cloud White|fc235299c310485f8ba9503dc9137d37_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Zwart_IH0338_01_00_standard.jpg 20c939f6dc70420ea6f64be525d98ad0_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Zwart_IH0338_02_standard_hover.jpg",
      "IH6477|Halo Silver / Lucid Pink / Green|8cf3de7c739c4619af8b43a9b7544805_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Grijs_IH6477_01_00_standard.jpg 823a14d77d46446cb3b1dd8ba8dce2e1_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Grijs_IH6477_02_standard_hover.jpg 73f9ba41ffbd477eb4b7b4c9ba6928a6_9366/Gazelle_Comfort_Closure_Elastic_Laces_Shoes_Kids_Grijs_IH6477_03_standard.jpg",
    ],
  },
  {
    name: "Barreda Decode Kids (28–35)", aud: "kids", cat: "Sneakers", price: 650, was: null, sizes: "28,29,30,31,32,33,34,35",
    desc: "The Barreda Decode in kids' sizes EU 28–35.",
    v: [
      "KH5617|Olive Two / Lime Tint|e89b8e5bf9384fa79e80030a272ca2e2_9366/Barreda_Decode_Schoenen_Kids_Groen_KH5617_HM1.jpg 73f9c28aa02945d799fbc3a110bdf95b_9366/Barreda_Decode_Schoenen_Kids_Groen_KH5617_HM3_hover.jpg e600172403d24f6399361f371e2caee0_9366/Barreda_Decode_Schoenen_Kids_Groen_KH5617_HM4.jpg",
      "JP6724|Off White / Collegiate Navy / Collegiate Green|b415aff0e9b5425aaff7624c0f47a0ac_9366/Barreda_Decode_Schoenen_Kids_Wit_JP6724_01_00_standard.jpg c6bdc15552b245d2afd4c5a318d9769a_9366/Barreda_Decode_Schoenen_Kids_Wit_JP6724_02_standard_hover.jpg 58241a551fa44b898c534f16147bcbfa_9366/Barreda_Decode_Schoenen_Kids_Wit_JP6724_03_standard.jpg ce217db348fb4420a1c5dd9edac0d264_9366/Barreda_Decode_Schoenen_Kids_Wit_JP6724_04_standard.jpg",
      "JP6725|Semi Lucid Red / Off White / Pure Ruby|544e564da0944f01a07dd9eecf434f68_9366/Barreda_Decode_Schoenen_Kids_Rood_JP6725_HM1.jpg 681a5f6fa5d94df8b6bbcaa7762bd002_9366/Barreda_Decode_Schoenen_Kids_Rood_JP6725_HM3_hover.jpg ec09be795cf94dd0b65b32858ca0c350_9366/Barreda_Decode_Schoenen_Kids_Rood_JP6725_HM4.jpg daed31be10574a548b634aaf5c49cc60_9366/Barreda_Decode_Schoenen_Kids_Rood_JP6725_HM5.jpg",
    ],
  },
  {
    name: "Adilette Aqua Slides Kids", aud: "kids", cat: "Slides", price: 250, was: null, sizes: "28,29,30,31,32,33,34,35",
    desc: "Quick-drying kids' slides for the pool, school sports and home.",
    v: [
      "F35555|Cloud White / Silver Metallic|6f309fc54c114ce9bacaa993017569f1_9366/adilette_Aqua_Badslippers_Kids_Wit_F35555_01_standard.jpg e7f22a3c8c134153bf3aa993017583e4_9366/adilette_Aqua_Badslippers_Kids_Wit_F35555_02_standard_hover.jpg d17e14f175194e0a81d8a9930180d34c_9366/adilette_Aqua_Badslippers_Kids_Wit_F35555_03_standard.jpg",
      "F35556|Core Black / Cloud White|e26494878fa84d29bca2a993018139b5_9366/adilette_Aqua_Badslippers_Kids_Zwart_F35556_01_standard.jpg 81986164989946cb99d9a99301815170_9366/adilette_Aqua_Badslippers_Kids_Zwart_F35556_02_standard_hover.jpg 41b90884d928486a9fb5a99301815ec1_9366/adilette_Aqua_Badslippers_Kids_Zwart_F35556_03_standard.jpg",
      "ID2621|Blue Burst / Cloud White|3736869e62cc45c896b4637053da3811_9366/adilette_Aqua_Badslippers_Kids_Blauw_ID2621_01_standard.jpg 977c35b7e23a4453be4c86dc64ed4fc0_9366/adilette_Aqua_Badslippers_Kids_Blauw_ID2621_02_standard_hover.jpg 5ccc96f6d1a44b12a52047784310a765_9366/adilette_Aqua_Badslippers_Kids_Blauw_ID2621_03_standard.jpg",
    ],
  },
  {
    name: "Essentials Tracksuit Kids", aud: "kids", cat: "Tracksuits", price: 650, was: 750, sizes: "104,110,116,122,128,134,140,152,164",
    desc: "Two-piece kids' tracksuit: zip jacket and matching pants. Sizes in cm height (104 = about 4 years, 164 = about 14).",
    v: [
      "GN3974|Black / White|44936cd1a90a444da5a0ac37012f1155_9366/adidas_Essentials_Trainingspak_Zwart_GN3974_01_laydown.jpg 49c806cb0a6549f6ae71ac37012f20ae_9366/adidas_Essentials_Trainingspak_Zwart_GN3974_03_laydown_hover.jpg 7565df2495284973843cac37012f3326_9366/adidas_Essentials_Trainingspak_Zwart_GN3974_04_laydown.jpg",
    ],
  },
  // ---- More apparel, slides, boots and accessories (English adidas.co.uk names and images) ----
  {
    name: "Adizero Evo SL 2", aud: "men", cat: "Running", price: 1800, was: null, sizes: SHOE, uk: true,
    desc: "Fast, light daily trainer with a Lightstrike Pro forefoot for tempo runs and race day.",
    v: [
      "LB0593|Cloud White / Core Black / Grey Four|366d8deac244404a9957c2d857d7b60a_9366/ADIZERO_Evo_SL_2_Shoes_M_White_LB0593_01_00_standard.jpg 16d2a9610aa844eb97f5df021492a7ff_9366/ADIZERO_Evo_SL_2_Shoes_M_White_LB0593_02_standard.jpg 2256444205dd4e0f88fd0d8005c6df4d_9366/ADIZERO_Evo_SL_2_Shoes_M_White_LB0593_03_standard.jpg",
      "KK3189|Core Black / Cloud White / Utility Black|cd7a673ccd234c4ba962344586b6bfba_9366/ADIZERO_Evo_SL_2_Shoes_M_Black_KK3189_01_00_standard.jpg 32b0ca8007c8461783cb809e833e831f_9366/ADIZERO_Evo_SL_2_Shoes_M_Black_KK3189_02_standard.jpg 4d7c1f2f88b7468599c597a3fbfe8a70_9366/ADIZERO_Evo_SL_2_Shoes_M_Black_KK3189_03_standard.jpg",
      "LB8797|Solar Turbo / Cloud White / Lucid Ray Blue|dc6ba40ccc9b424097ca88f06eddd7d3_9366/Adizero_EVO_SL_2_Shoes_Pink_LB8797_HM1.jpg 1ce2832f6284468296b17782cc571b33_9366/Adizero_EVO_SL_2_Shoes_Pink_LB8797_HM3_hover.jpg 82a61626dbe0489fa557112d9e28f978_9366/Adizero_EVO_SL_2_Shoes_Pink_LB8797_HM4.jpg",
    ],
  },
  {
    name: "Galaxy 8 Running Shoes", aud: "men", cat: "Running", price: 700, was: null, sizes: SHOE, uk: true,
    desc: "Everyday running shoe with soft Cloudfoam cushioning and a breathable mesh upper.",
    v: [
      "HQ2748|Cloud White / Core Black / Cloud White|dbf49cb237ba4b7faf64e87165a27157_9366/Galaxy_8_Running_Shoes_White_HQ2748_HM1.jpg a8a2075fa72a4f78a1e77a325ee463f1_9366/Galaxy_8_Running_Shoes_White_HQ2748_HM3_hover.jpg 6b0f2a09163343b099b2cb5430802236_9366/Galaxy_8_Running_Shoes_White_HQ2748_HM4.jpg",
      "HQ2747|Core Black / Core Black / Cloud White|16066cda06a74d06820b9afdac95d8c6_9366/Galaxy_8_Running_Shoes_Black_HQ2747_HM1.jpg 7a9ab19652f14f3abad923fb34260d64_9366/Galaxy_8_Running_Shoes_Black_HQ2747_HM3_hover.jpg 7291fbea0dec4586a62c989ea4c622ac_9366/Galaxy_8_Running_Shoes_Black_HQ2747_HM4.jpg",
      "KH5609|Cloud White / Dark Blue / Core White|6de66759abc0428c9e246c8f41a805a5_9366/GALAXY_8_RUNNING_SHOES_White_KH5609_HM1.jpg 8241929d2d754c5a9a52b448bcb224ba_9366/GALAXY_8_RUNNING_SHOES_White_KH5609_HM3_hover.jpg 22feedd325284005b5c06434bd017c68_9366/GALAXY_8_RUNNING_SHOES_White_KH5609_HM4.jpg",
    ],
  },
  {
    name: "Duramo SL 2 Running Shoes", aud: "men", cat: "Running", price: 800, was: 900, sizes: SHOE, uk: true,
    desc: "Light, cushioned runner for daily miles and the gym. Comfortable straight out of the box.",
    v: [
      "IH8215|Cloud White / Core Black / Halo Silver|a73975545aa740b19fbeedf6960311e6_9366/Duramo_SL_2_Running_Shoes_White_IH8215_HM1.jpg 40388f795335489283ee56c45b88439e_9366/Duramo_SL_2_Running_Shoes_White_IH8215_HM3_hover.jpg c0e71cba9fa74d079d77e1e4f1c3f0e1_9366/Duramo_SL_2_Running_Shoes_White_IH8215_HM4.jpg",
      "HQ0811|Cloud White / Collegiate Green / Core Black|a06c4d30e04e4729b50ee6b81d741527_9366/Duramo_SL_2_Running_Shoes_White_HQ0811_HM1.jpg 442f637ff9aa407ba63456cdb91bfe37_9366/Duramo_SL_2_Running_Shoes_White_HQ0811_HM3_hover.jpg c82cf33d398d4cd59ba6570fc47cdc57_9366/Duramo_SL_2_Running_Shoes_White_HQ0811_HM4.jpg",
      "KJ4150|Dual Indigo / Iron Metallic / Mystery Ink|0c7c79b2637a42488cef1e5b4b9e3614_9366/Duramo_SL_2_Running_Shoes_Blue_KJ4150_HM1.jpg 656ebfc16b0e46898cd77c39f3bead25_9366/Duramo_SL_2_Running_Shoes_Blue_KJ4150_HM3_hover.jpg 6f8c938efe1d443ca169918f038aaa85_9366/Duramo_SL_2_Running_Shoes_Blue_KJ4150_HM4.jpg",
    ],
  },
  {
    name: "adilette Slides", aud: "unisex", cat: "Slides", price: 450, was: null, sizes: "37,38,39,40 1/2,42,43,44 1/2,46,47", uk: true,
    desc: "The original 3-Stripes slide: contoured footbed and a soft one-piece strap.",
    v: [
      "280648|White / Core Black / White|09fc547beb6e40baab81a807010b0bcc_9366/adilette_Slides_White_280648_01_standard.jpg cc3a13ec9a114765a9e4a44100f3cc8c_9366/adilette_Slides_White_280648_02_standard_hover.jpg 185aaf9e1b1e4d4ea0e2a44100f3c6d7_9366/adilette_Slides_White_280648_03_standard.jpg",
      "288022|Adiblue / White / Adi Blue|b26b8d0ea5254529ae5ba7fa00deedd6_9366/adilette_Slides_Blue_288022_01_standard.jpg ba2804e6fd694ee298c5a36800b29a52_9366/adilette_Slides_Blue_288022_02_standard_hover.jpg cb5023b5dc1e4479be99a36800b292f4_9366/adilette_Slides_Blue_288022_03_standard.jpg",
      "JH9002|Power Blue / Solar Red / Power Blue|a2e641e735ad4988983edb2f6d1b8a19_9366/Adilette_Slides_Blue_JH9002_01_standard.jpg ecd44369eba94e7b8f6623d0eb966a7f_9366/Adilette_Slides_Blue_JH9002_02_standard_hover.jpg 36ec16c889414c87aaf0db8f973a47b1_9366/Adilette_Slides_Blue_JH9002_03_standard.jpg",
    ],
  },
  {
    name: "Adimule Slides", aud: "unisex", cat: "Slides", price: 1100, was: null, sizes: "37,38,39,40 1/2,42,43,44 1/2,46,47", uk: true,
    desc: "Closed-toe suede mule with a gum sole. Slip on, step out.",
    v: [
      "IH6907|Olive Strata / Olive Strata / Gum|d034e5a4e9f54deca3bbf750cafadc2c_9366/ADIMULE_SLIDES_Green_IH6907_01_00_standard.jpg e9ea87f958b648c2ad6a7a0a3d318913_9366/ADIMULE_SLIDES_Green_IH6907_02_standard_hover.jpg 6b53735ddb8e4a82be7c4a89a5286555_9366/ADIMULE_SLIDES_Green_IH6907_03_standard.jpg",
      "KZ6734|Core Black / Core Black / Aurora Coffee|12aa269639d446aa8ce1bba0a3c54ff8_9366/ADIMULE_SLIDES_Black_KZ6734_01_00_standard.jpg 008966d9b7d149d2844255288db20e30_9366/ADIMULE_SLIDES_Black_KZ6734_02_standard_hover.jpg fa83f0958d244cb19e746ba354fe0efe_9366/ADIMULE_SLIDES_Black_KZ6734_03_standard.jpg",
    ],
  },
  {
    name: "Adilette III Slides", aud: "unisex", cat: "Slides", price: 550, was: null, sizes: "37,38,39,40 1/2,42,43", uk: true,
    desc: "Chunky, cushioned slide with a padded strap. Built for all-day comfort.",
    v: [
      "LA7641|Aurora Coffee / Off White / Aurora Coffee|e69d77192b10446294e9b895d26d059a_9366/Adilette_III_Slides_Brown_LA7641_01_00_standard.jpg d64754bc0023414b805ce9100d72fd08_9366/Adilette_III_Slides_Brown_LA7641_02_standard_hover.jpg 5ebff45f71d94a07bf3ef5fd4213339e_9366/Adilette_III_Slides_Brown_LA7641_03_standard.jpg",
      "LA7640|Off White / Aurora Coffee / Off White|cd708ab966744c9abb6d96619c2df096_9366/Adilette_III_Slides_White_LA7640_01_00_standard.jpg 3f1c67ac486e47cfa5077ee742b57ad6_9366/Adilette_III_Slides_White_LA7640_02_standard_hover.jpg b434c778fe284c7ba3c3c58f9cf498b2_9366/Adilette_III_Slides_White_LA7640_03_standard.jpg",
      "HQ8094|Light Cinnamon / Light Cinnamon / Light Cinnamon|6d10c3d0be35469fbbf7e277bf3b992e_9366/Adilette_III_Slides_Beige_HQ8094_01_00_standard.jpg bd1a506506ca45e99de5af8e16b06be7_9366/Adilette_III_Slides_Beige_HQ8094_02_standard_hover.jpg 15558a41841549f3b314cc6a57f7d85d_9366/Adilette_III_Slides_Beige_HQ8094_03_standard.jpg",
    ],
  },
  {
    name: "Predator Pro FG Boots", aud: "unisex", cat: "Football boots", price: 1900, was: null, sizes: SHOE, uk: true,
    desc: "Fold-over-tongue Predator with grippy Strikeskin for control on firm natural grass.",
    v: [
      "KI2522|Tech Indigo / Cloud White / Lucid Red|ce26ddb1c9bc45d6afb2d48d4e04ed48_9366/Predator_Pro_Fold-Over_Tongue_Firm_Ground_Football_Boots_Blue_KI2522_01_00_standard_hover.jpg def2af7034de454e82ace1057cbdb160_9366/Predator_Pro_Fold-Over_Tongue_Firm_Ground_Football_Boots_Blue_KI2522_22_model.jpg b39abbcf41a74840913e837b65d0ea46_9366/Predator_Pro_Fold-Over_Tongue_Firm_Ground_Football_Boots_Blue_KI2522_HM53.jpg",
    ],
  },
  {
    name: "Copa Pure 3 Club Turf Boots", aud: "unisex", cat: "Football boots", price: 650, was: null, sizes: "39 1/3,40,41 1/3,42,43 1/3,44,44 2/3,45 1/3,46", uk: true,
    desc: "Soft-touch Copa with a turf outsole for astro and hard pitches.",
    v: [
      "JR2893|Core Black / Cloud White / Lucid Lemon|dfe25b36accf48dfb193fcc80e804c08_9366/Copa_Pure_3_Club_Turf_Boots_Black_JR2893_01_00_standard.jpg 74b1f3c200eb4419ab265f0c5fa4d9ee_9366/Copa_Pure_3_Club_Turf_Boots_Black_JR2893_22_model.jpg 6e9a73ac5d4046f8a2a874838893a3a0_9366/Copa_Pure_3_Club_Turf_Boots_Black_JR2893_02_standard.jpg",
    ],
  },
  {
    name: "Classic Track Pants", aud: "women", cat: "Pants", price: 750, was: null, sizes: "XS,S,M,L,XL", uk: true,
    desc: "Slim 3-Stripes track pants in soft tricot, with a zip at each ankle.",
    v: [
      "LI4844|Dark Brown / Warm Vanilla|75ee7e2dc79745d7911f3490f5d4d58c_9366/CLASSIC_TRACK_PANTS_Brown_LI4844_21_model.jpg 3cc497daea944912806e75de5dc2bd4c_9366/CLASSIC_TRACK_PANTS_Brown_LI4844_23_hover_model.jpg 77b0342e1546457e83fb20ecd4891efa_9366/CLASSIC_TRACK_PANTS_Brown_LI4844_25_model.jpg",
      "LG2680|Team Maroon 2 / Clear Pink|4980f60159bf434fb600e325282fbc43_9366/CLASSIC_TRACK_PANTS_Burgundy_LG2680_21_model.jpg 7c0e29bab2c54bbda4f54b3fe717c448_9366/CLASSIC_TRACK_PANTS_Burgundy_LG2680_23_hover_model.jpg 612a4cb69a1845f98c6c29ed34ed59fc_9366/CLASSIC_TRACK_PANTS_Burgundy_LG2680_25_model_hover.jpg",
      "LG2679|Cargo Brown / Clear Pink|f42559c2364a41678352259d8de2e90f_9366/CLASSIC_TRACK_PANTS_Brown_LG2679_21_model.jpg 0eee9cb719244870b10c592afd75b29f_9366/CLASSIC_TRACK_PANTS_Brown_LG2679_23_hover_model.jpg d5caaf07fae14327ae587234d53ca860_9366/CLASSIC_TRACK_PANTS_Brown_LG2679_25_model.jpg",
    ],
  },
  {
    name: "Oversized Track Pants", aud: "men", cat: "Pants", price: 750, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Relaxed, roomy track pants with 3-Stripes down the legs. Easy fit for every day.",
    v: [
      "LD4558|Team Maroon 2 / Off White|7dbe842e24ae4da6957c926c535af963_9366/OVERSIZED_TRACK_Trousers_Burgundy_LD4558_21_model.jpg 78fc50c805ed4b7db2ca38a4ec4d6d52_9366/OVERSIZED_TRACK_Trousers_Burgundy_LD4558_23_hover_model.jpg 010ddd3a1f464dab88f0ded0b3f2f544_9366/OVERSIZED_TRACK_Trousers_Burgundy_LD4558_25_model.jpg",
      "LD2023|Team Navy Blue 2 / White|c709219b4fe149a0860e17aaf5cafdd5_9366/OVERSIZED_TRACK_Trousers_Blue_LD2023_21_model.jpg fe2c2b9a2c75453da60cb9096d786eed_9366/OVERSIZED_TRACK_Trousers_Blue_LD2023_23_hover_model.jpg e872ba97365e4f859ab9249eedf7f244_9366/OVERSIZED_TRACK_Trousers_Blue_LD2023_25_model.jpg",
      "KS7530|Black|644ddd68d08046c89f891b790da473e7_9366/OVERSIZED_TRACK_Trousers_Black_KS7530_21_model.jpg 3145eccfb8794105b4315c9b1d657772_9366/OVERSIZED_TRACK_Trousers_Black_KS7530_23_hover_model.jpg bdf665281ed54e8e8d9587f3162c5496_9366/OVERSIZED_TRACK_Trousers_Black_KS7530_25_model.jpg",
    ],
  },
  {
    name: "Advanced Archive Track Pants", aud: "women", cat: "Pants", price: 950, was: 1100, sizes: "XS,S,M,L,XL", uk: true,
    desc: "Archive-inspired track pants in contrast colours with a loose, straight leg.",
    v: [
      "LK0691|Dark Brown / Silver Blue|f2b2326cc5c84d739b8cd8ff5d2c0975_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Brown_LK0691_21_model.jpg 60598426b87f41678d799c9e6bdf4f83_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Brown_LK0691_23_hover_model.jpg 3f57182e2a164feb964fff9f277c480e_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Brown_LK0691_25_model.jpg",
      "LK0702|Khaki Three / Team Navy Blue 2|6a3b5c87792f46d8b8c0779a26c7b754_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Beige_LK0702_21_model.jpg 6a1e9b8e61264ea293d58398072deae8_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Beige_LK0702_23_hover_model.jpg a62da15ea6ac43ccbb6fa1f690fd7f50_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Beige_LK0702_25_model.jpg",
      "LK0690|Wild Sepia / Silver Blue|777e7778c8e64927907155c4348e1a74_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Red_LK0690_21_model.jpg 97827c72668d44c79b7a367c5c261d0e_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Red_LK0690_23_hover_model.jpg 19faa2cbfb5f4faabecd47b8d979a664_9366/ADVANCED_ARCHIVE_SEASON_3_TRACK_Trousers_Red_LK0690_25_model.jpg",
    ],
  },
  {
    name: "Firebird Track Pants", aud: "men", cat: "Tracksuits", price: 800, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "The Firebird bottoms: shiny tricot, tapered leg, zip pockets. Pairs with the Firebird top.",
    v: [
      "KD8315|Black|1651f914a4f0430490ed636fb21d1cf6_9366/Firebird_Track_Tracksuit_Bottoms_Black_KD8315_21_model.jpg df1c1940e06f447d82611b70bf79a5e9_9366/Firebird_Track_Tracksuit_Bottoms_Black_KD8315_23_hover_model.jpg b2a4ff6d6e6c44a39e8f80a5b8a26631_9366/Firebird_Track_Tracksuit_Bottoms_Black_KD8315_25_model.jpg",
      "KS7474|Silver Pebble|af91c58818a54ea59d67eed0aeda8252_9366/Firebird_Track_Tracksuit_Bottoms_Green_KS7474_21_model.jpg 9d5727de5c5d4f52a4b0ace756f1e5aa_9366/Firebird_Track_Tracksuit_Bottoms_Green_KS7474_23_hover_model.jpg 52783f7946614636a1c73c9191e37aad_9366/Firebird_Track_Tracksuit_Bottoms_Green_KS7474_25_model.jpg",
      "KS7473|Branch|a8edd3b0ff144ba286643f27720e2ce0_9366/Firebird_Track_Tracksuit_Bottoms_Brown_KS7473_21_model.jpg 32c7fb8f34014c54a8eb9a082c6f21bf_9366/Firebird_Track_Tracksuit_Bottoms_Brown_KS7473_23_hover_model.jpg 2fe2fda2b1f5425589d767afe1d483f3_9366/Firebird_Track_Tracksuit_Bottoms_Brown_KS7473_25_model.jpg",
    ],
  },
  {
    name: "Signature Firebird Track Pants", aud: "men", cat: "Tracksuits", price: 850, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Firebird track pants with signature details from the adidas archive.",
    v: [
      "LE1727|Dark Brown|29854a422a6e475386128544a137abe6_9366/Signature_Firebird_Track_Tracksuit_Bottoms_Brown_LE1727_21_model.jpg e980ca70e86045c1a52a919541009f41_9366/Signature_Firebird_Track_Tracksuit_Bottoms_Brown_LE1727_23_hover_model.jpg a9a74946a4a54d4997eda79eff1c0cee_9366/Signature_Firebird_Track_Tracksuit_Bottoms_Brown_LE1727_25_model.jpg",
      "KU3306|Team Maroon 2|42716011335c47dbbc59b1c5a375ced6_9366/Franz_Beckenbauer_Signature_Firebird_Track_Tracksuit_Bottoms_Burgundy_KU3306_21_model.jpg 1a42a7e8026e4065a57a4dbb9c300856_9366/Franz_Beckenbauer_Signature_Firebird_Track_Tracksuit_Bottoms_Burgundy_KU3306_23_hover_model.jpg 55b1515237df4554bc240cdd13232c89_9366/Franz_Beckenbauer_Signature_Firebird_Track_Tracksuit_Bottoms_Burgundy_KU3306_25_model.jpg",
      "KU3304|Aurora Ivy|73fa39f84bb648bb817e42d748283f40_9366/Franz_Beckenbauer_Signature_Firebird_Track_Tracksuit_Bottoms_Green_KU3304_21_model.jpg de41bb9e2fda4f9db30629896b0db065_9366/Franz_Beckenbauer_Signature_Firebird_Track_Tracksuit_Bottoms_Green_KU3304_23_hover_model.jpg 3d34170e01f94d00a8fcaa1af2f76149_9366/Franz_Beckenbauer_Signature_Firebird_Track_Tracksuit_Bottoms_Green_KU3304_25_model.jpg",
    ],
  },
  {
    name: "Firebird Relaxed Barrel Track Pants", aud: "women", cat: "Tracksuits", price: 900, was: null, sizes: "XS,S,M,L,XL", uk: true,
    desc: "Barrel-leg Firebird with a relaxed fit and classic 3-Stripes.",
    v: [
      "LC9041|Cargo Brown / Off White|7a5f0713f8b94360b2c6cca4930925b7_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Brown_LC9041_21_model.jpg 79ef1261364c41ecbc29aac47ef52cc7_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Brown_LC9041_23_hover_model.jpg da5bb3eea7cf475c9b7fb16b0491855b_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Brown_LC9041_25_model.jpg",
      "KY6671|Black / White|05411245693d4d219f76b92d8d755c83_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Black_KY6671_21_model.jpg c7037c6947554ea598c5c550976f88c0_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Black_KY6671_23_hover_model.jpg b139739aa4e046668e58199f7532bc52_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Black_KY6671_25_model.jpg",
      "LI4853|Sandy Pink / Dark Brown|95cea58d2e0e47318d11ace6e2708711_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Pink_LI4853_21_model.jpg 5acc164ae6c24e24b489fd8a69ea1e70_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Pink_LI4853_23_hover_model.jpg 16fffd6ebe3e41d79b673ea960dfe3a1_9366/Firebird_Relaxed_Barrel_Track_Tracksuit_Bottoms_Pink_LI4853_25_model.jpg",
    ],
  },
  {
    name: "adiSignature 3-Stripes Full-Zip Hoodie", aud: "unisex", cat: "Hoodies", price: 950, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Heavyweight full-zip hoodie with 3-Stripes on the sleeves and a roomy hood.",
    v: [
      "KY4243|Pulse Magenta / Off White|5fcb0bdb3a6e4154acdfb9ecd5caa296_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Pink_KY4243_21_model.jpg 8b9224a2904c4398a254510fc7a3a8cb_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Pink_KY4243_20_01_model.jpg 8a62b1001c0d4bc8a2fc7484db337036_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Pink_KY4243_41_detail.jpg",
      "LI3751|Dark Brown / Off White|8794b121bafc451bbbb281b7bcf453f2_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Brown_LI3751_21_model.jpg e8ec463b7bc14b849b0c0b37f0828c5b_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Brown_LI3751_20_01_model.jpg a718999f9c234f829ae5f6399dc853c5_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Brown_LI3751_41_detail.jpg",
      "LD3981|Light Grey Heather / Off White|68344b25803e41d6bfd6dd80c03c24c4_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Grey_LD3981_21_model.jpg 249ad3469e4f4acc8ca04da7c9f70cda_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Grey_LD3981_20_01_model.jpg 346090d312b94c83a5fc1d04b79bb83f_9366/adiSignature_3_Stripes_Full_Zip_Hoodie_Grey_LD3981_41_detail.jpg",
    ],
  },
  {
    name: "Essentials Oversized Fleece Hoodie", aud: "women", cat: "Hoodies", price: 700, was: null, sizes: "XS,S,M,L,XL", uk: true,
    desc: "Cosy oversized fleece hoodie with a soft brushed inside.",
    v: [
      "LD0606|Earth Strata|eb854ada0256475f85a083a954adab27_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Brown_LD0606_21_model.jpg 866f6e0721614502b9771451caed7641_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Brown_LD0606_23_hover_model.jpg efac295fae354a1fb344916101106178_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Brown_LD0606_25_model.jpg",
      "KS4828|Black|8d8afdf38c354c169b053d3d29b5fa0b_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Black_KS4828_21_model.jpg 74d7bd6c59994068aec2b2fed03d2b5f_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Black_KS4828_23_hover_model.jpg fdbe47840aef46cf98cf1f5d06c0d248_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Black_KS4828_25_model.jpg",
      "KT2274|Maroon|70c7beb8defa444c80b36ba9dba344f0_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Burgundy_KT2274_21_model.jpg ff79b580a40740d589140dad75585d72_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Burgundy_KT2274_23_hover_model.jpg 7a7ef9fec47c4752946ee2a5d0103a17_9366/ESSENTIALS_OVERSIZED_FLEECE_HOODIE_Burgundy_KT2274_25_model.jpg",
    ],
  },
  {
    name: "Adilenium 6 Full-Zip Spacer Hoodie", aud: "men", cat: "Hoodies", price: 1050, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Structured spacer-knit hoodie with a full zip and clean lines.",
    v: [
      "LH3306|Burgundy / Orange|ea7eb966c9354780803c6567fa88cd58_9366/ADILENIUM_6_FULL_ZIP_SPACER_HOODIE_Sweatshirt_Burgundy_LH3306_000_plp_model.jpg 8468e0cc01594211a3fb868b494ab46f_9366/ADILENIUM_6_FULL_ZIP_SPACER_HOODIE_Sweatshirt_Burgundy_LH3306_23_hover_model.jpg 857f231ebf7d466cbfaa543758804dc2_9366/ADILENIUM_6_FULL_ZIP_SPACER_HOODIE_Sweatshirt_Burgundy_LH3306_25_model.jpg",
      "LH3304|Maroon|0caa5be4281f41848315ab077a5e87ae_9366/ADILENIUM_6_FULL_ZIP_SPACER_HOODIE_Sweatshirt_Burgundy_LH3304_21_model.jpg 39edf2baa2ef490c9588c4621d868a2c_9366/ADILENIUM_6_FULL_ZIP_SPACER_HOODIE_Sweatshirt_Burgundy_LH3304_23_hover_model.jpg eabe39607032443c923b89d76ba6dc97_9366/ADILENIUM_6_FULL_ZIP_SPACER_HOODIE_Sweatshirt_Burgundy_LH3304_25_model.jpg",
    ],
  },
  {
    name: "D4T Workout T-Shirt", aud: "men", cat: "T-shirts", price: 450, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Sweat-wicking training tee that stays light and dry through tough sessions.",
    v: [
      "KU9974|Black|fec905730c3745fb946829c010b3a233_9366/D4T_Workout_T-Shirt_Black_KU9974_21_model.jpg 1132cbc8bb7544b1a431aeaa02fc2d6d_9366/D4T_Workout_T-Shirt_Black_KU9974_23_hover_model.jpg 9fa86cb9e7af4ffc9de89fc9adc7d2d1_9366/D4T_Workout_T-Shirt_Black_KU9974_HM54.jpg",
      "KY3483|Semi Solar Aqua|0bdc1a3311bb4aca9c5158767a0afeb6_9366/D4T_Workout_T-Shirt_Turquoise_KY3483_21_model.jpg 5c5b0890d71e41978b2cf3d37a53b584_9366/D4T_Workout_T-Shirt_Turquoise_KY3483_23_hover_model.jpg 0fb2eb0bac2a4935b5edd9d5d64cc76f_9366/D4T_Workout_T-Shirt_Turquoise_KY3483_HM54.jpg",
      "KY3482|Silver Blue|f1fabe959ed64674aef53d7f5cd48fae_9366/D4T_Workout_T-Shirt_Blue_KY3482_21_model.jpg ae2a23db0dbf44e3ad88addc03f513d7_9366/D4T_Workout_T-Shirt_Blue_KY3482_23_hover_model.jpg 154355961a2046479c602ca073d8c8f0_9366/D4T_Workout_T-Shirt_Blue_KY3482_HM54.jpg",
    ],
  },
  {
    name: "Tartan Oversized Graphic T-Shirt", aud: "men", cat: "T-shirts", price: 400, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Oversized cotton tee with a tartan Trefoil graphic.",
    v: [
      "LZ5563|Chalk White / Shadow Red|8cde41d4af094a06a00cf73c769767db_9366/TARTAN_OVERSIZED_GRAPHIC_T-Shirt_White_LZ5563_000_plp_model.jpg c84bf178d9a94d9c911b13a3d18e1968_9366/TARTAN_OVERSIZED_GRAPHIC_T-Shirt_White_LZ5563_23_hover_model.jpg 98ba8399e81445deb4f567ffd7614f2c_9366/TARTAN_OVERSIZED_GRAPHIC_T-Shirt_White_LZ5563_25_model.jpg",
      "LZ5562|Chalk White / Night Indigo|e78b4fc841c04ae4bef7ebc0ef67e6c8_9366/TARTAN_OVERSIZED_GRAPHIC_T-Shirt_White_LZ5562_000_plp_model.jpg f0fa1e51ce93491f9c23b2bebdac9213_9366/TARTAN_OVERSIZED_GRAPHIC_T-Shirt_White_LZ5562_23_hover_model.jpg 1d7a2bd526924ef2bbc9daf19744f86a_9366/TARTAN_OVERSIZED_GRAPHIC_T-Shirt_White_LZ5562_25_model.jpg",
    ],
  },
  {
    name: "Essentials Boyfriend T-Shirt", aud: "women", cat: "T-shirts", price: 300, was: null, sizes: "XS,S,M,L,XL", uk: true,
    desc: "Relaxed boyfriend-fit cotton tee with a small logo.",
    v: [
      "LC9146|Dark Brown|e67e7f95ccce4119bc67d5467a846e45_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Brown_LC9146_21_model.jpg 6f227d8faca8494596b2b41e98a819bf_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Brown_LC9146_23_hover_model.jpg c46318c2251048ad9e5662505e5e23e2_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Brown_LC9146_25_model.jpg",
      "KW0202|Frozen Purple|6922febe530e48b886ff5025e6ccde53_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Purple_KW0202_21_model.jpg 46e02f8edaae4ede99954cb5c7adf79a_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Purple_KW0202_23_hover_model.jpg 0dd3a6ebe1a44d549a8e54cd08ab7639_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Purple_KW0202_25_model.jpg",
      "KT4803|Warm Vanilla|345e20a459b24ce1bb52d561c07b3712_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Yellow_KT4803_21_model.jpg 45829e1cab5b4f04b8fb00789bd28ad9_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Yellow_KT4803_23_hover_model.jpg c3317b6d94cd42f182f55c8842a2f83d_9366/ESSENTIALS_BOYFRIEND_T-Shirt_Yellow_KT4803_25_model.jpg",
    ],
  },
  {
    name: "Manchester United Icons Jersey", aud: "unisex", cat: "Jerseys", price: 950, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Retro-styled Man United Icons jersey celebrating club legends.",
    v: [
      "LD0326|Black|6dd92f3c3c3845f399b2f658145aba4e_9366/Manchester_United_Icons_Jersey_Black_LD0326_20_01_model.jpg e80f5300a71341baac7958cebf8169c5_9366/Manchester_United_Icons_Jersey_Black_LD0326_20_02_hover_model.jpg a062e0467d374bc4b450d62ba9e20e6c_9366/Manchester_United_Icons_Jersey_Black_LD0326_21_model.jpg",
      "KU6973|MUFC Red|db64da938e5d4526ac6b826525fd73b0_9366/Manchester_United_Icons_Jersey_Red_KU6973_20_01_model.jpg 980929c3e67d4aeeae20e990cd33f245_9366/Manchester_United_Icons_Jersey_Red_KU6973_20_02_hover_model.jpg a0fe4bf77d5f44229a91b7266941bd56_9366/Manchester_United_Icons_Jersey_Red_KU6973_21_model.jpg",
    ],
  },
  {
    name: "FC Bayern 26/27 Training Jersey", aud: "men", cat: "Jerseys", price: 650, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Bayern's 26/27 training top in breathable AEROREADY fabric.",
    v: [
      "LC9027|Night Brown|949c889a2fc84f1a8a0b44b95d472f7d_9366/FC_Bayern_26-27_Training_Jersey_Brown_LC9027_21_model.jpg a63581c196d24de99238ccb5e3c2be94_9366/FC_Bayern_26-27_Training_Jersey_Brown_LC9027_23_hover_model.jpg bc1ac24c518d4912a0e380dc6d5f67c2_9366/FC_Bayern_26-27_Training_Jersey_Brown_LC9027_25_model.jpg",
    ],
  },
  {
    name: "Juventus 26/27 Pre-Match Jersey", aud: "men", cat: "Jerseys", price: 800, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Juventus warm-up jersey for 26/27, as worn before kick-off.",
    v: [
      "LC7359|Black / Bright Yellow|31d21b93646247dca0de671f54074e8c_9366/Juventus_26-27_Pre-Match_Jersey_Black_LC7359_21_model.jpg f2c07b27ce474499a7939b1c07131807_9366/Juventus_26-27_Pre-Match_Jersey_Black_LC7359_23_hover_model.jpg 85dde5e59b43436fbb87bbe7ea07af63_9366/Juventus_26-27_Pre-Match_Jersey_Black_LC7359_25_model.jpg",
    ],
  },
  {
    name: "Ajax 26/27 Away Shorts", aud: "men", cat: "Shorts", price: 500, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Ajax away shorts for 26/27 with an elastic waist and drawcord.",
    v: [
      "JZ4688|Black / Hazy Orange|cfcf908692c94277af8bc29c633a8a68_9366/Ajax_Amsterdam_26-27_Away_Shorts_Black_JZ4688_21_model.jpg c8ede7ce7058481faa3b50afa9902ab3_9366/Ajax_Amsterdam_26-27_Away_Shorts_Black_JZ4688_23_hover_model.jpg b391110e3d6d4646ba1f8abfc7b2580a_9366/Ajax_Amsterdam_26-27_Away_Shorts_Black_JZ4688_25_model.jpg",
    ],
  },
  {
    name: "adi365 Formotion 2-in-1 Shorts", aud: "men", cat: "Shorts", price: 550, was: null, sizes: "XS,S,M,L,XL,2XL", uk: true,
    desc: "Running shorts with a built-in liner and a phone pocket.",
    v: [
      "JZ7711|Black|c7e94c7fc2944d7a821a82f7d5c42717_9366/adi365_FORMOTION_2in1_Shorts_Black_JZ7711_21_model.jpg 2af54a47b7ea4ba6b00116402be573ce_9366/adi365_FORMOTION_2in1_Shorts_Black_JZ7711_23_model.jpg deaa85e702fe46ee9306813f3e557698_9366/adi365_FORMOTION_2in1_Shorts_Black_JZ7711_25_model.jpg",
      "JZ7713|Wonder Cargo|86277e5f7bf1409db8663e218c968338_9366/adi365_FORMOTION_2in1_Shorts_Brown_JZ7713_21_model.jpg 04b197e0b2264f4ebbd4a10d6451c391_9366/adi365_FORMOTION_2in1_Shorts_Brown_JZ7713_23_model.jpg 2aa17d58746b40468f44969d70ed90fb_9366/adi365_FORMOTION_2in1_Shorts_Brown_JZ7713_25_model.jpg",
      "JZ7715|Tech Indigo|0cf1a882465e41a6ae745acbe81bd19b_9366/adi365_FORMOTION_2in1_Shorts_Blue_JZ7715_21_model.jpg 9aaff308d14845f1b8811a39594d8655_9366/adi365_FORMOTION_2in1_Shorts_Blue_JZ7715_23_model.jpg eba019885b7d46e6a65b9db709e8fb54_9366/adi365_FORMOTION_2in1_Shorts_Blue_JZ7715_25_model.jpg",
    ],
  },
  {
    name: "Sequins Shorts", aud: "women", cat: "Shorts", price: 650, was: null, sizes: "XS,S,M,L,XL", uk: true,
    desc: "Statement sequin shorts with an elastic waist. Night-out ready.",
    v: [
      "KY9290|Black|04b08399c23344d18edaec59b8c30eb9_9366/Sequins_Shorts_Black_KY9290_21_model.jpg ec6727d9750147d5bec7b2931eafaef7_9366/Sequins_Shorts_Black_KY9290_23_hover_model.jpg 1ef9b828b45f4693b0c3119bc0b5aac6_9366/Sequins_Shorts_Black_KY9290_25_model.jpg",
    ],
  },
  {
    name: "Canvas 5-Panel Cap", aud: "unisex", cat: "Caps", price: 250, was: null, sizes: "S/M,M/L,L/XL", uk: true,
    desc: "Washed canvas 5-panel cap with an adjustable strap.",
    v: [
      "KW6877|Aurora Coffee / Light Cinnamon|fdf5115697154b509ea3d588fa20ac91_9366/CANVAS_5_PANEL_CAP_Brown_KW6877_01_00_standard.jpg 852b788f2eb641a797c27ecbffb860ad_9366/CANVAS_5_PANEL_CAP_Brown_KW6877_02_standard_hover.jpg e47345418ef64b7eb07de18b2f05327d_9366/CANVAS_5_PANEL_CAP_Brown_KW6877_41_detail.jpg",
      "KS9566|Night Indigo / Ivory|a936e043d983456b9465c3eacd107f00_9366/CANVAS_5_PANEL_CAP_Blue_KS9566_01_00_standard.jpg d70ed2c167134c94b04fb9dcedea8d25_9366/CANVAS_5_PANEL_CAP_Blue_KS9566_27_model.jpg dafa3c3936894319b9df94610b3c92cc_9366/CANVAS_5_PANEL_CAP_Blue_KS9566_28_model_hover.jpg",
    ],
  },
  {
    name: "Adicolor Classic Trefoil Cap", aud: "unisex", cat: "Caps", price: 250, was: null, sizes: "S/M,M/L,L/XL", uk: true,
    desc: "Six-panel baseball cap with an embroidered Trefoil.",
    v: [
      "JC6023|Black|714b6f4c2adf458ba8ed6bca0c72178b_9366/Adicolor_Classic_Trefoil_Baseball_Cap_Black_JC6023_01_00_standard.jpg c8902b47a66b4c9cba83f3c57b82805e_9366/Adicolor_Classic_Trefoil_Baseball_Cap_Black_JC6023_02_standard_hover.jpg 107b37129c8842158670230a24a3cd4d_9366/Adicolor_Classic_Trefoil_Baseball_Cap_Black_JC6023_41_detail_hover.jpg",
      "JC6025|White|84a86cd02da44963aead665c8aabb477_9366/Adicolor_Classic_Trefoil_Baseball_Cap_White_JC6025_01_00_standard.jpg b0444f2f4e4246ff8961c4a3551985d7_9366/Adicolor_Classic_Trefoil_Baseball_Cap_White_JC6025_02_standard_hover.jpg a57656d6648e4c14a264fc994f61d0cd_9366/Adicolor_Classic_Trefoil_Baseball_Cap_White_JC6025_41_detail_hover.jpg",
      "LE9848|Olive Two|f5f76d7648d94657adfb8c2911cb99a2_9366/Adicolor_Classic_Trefoil_Baseball_Cap_Green_LE9848_01_00_standard.jpg 46d2862e4a4640d49f71161d6538682a_9366/Adicolor_Classic_Trefoil_Baseball_Cap_Green_LE9848_02_standard_hover.jpg 816b321cb3d4462b9c7accc5303daefb_9366/Adicolor_Classic_Trefoil_Baseball_Cap_Green_LE9848_41_detail.jpg",
    ],
  },
  {
    name: "Dad Cap Tonal Logo", aud: "unisex", cat: "Caps", price: 300, was: null, sizes: "S/M,M/L,L/XL", uk: true,
    desc: "Soft, low-profile dad cap with a tone-on-tone logo.",
    v: [
      "KA7187|Black / Grey Six|bd9171b5c8d84e148cce0f8fac5ff9e3_9366/DAD_CAP_TONAL_LOGO_Black_KA7187_01_00_standard.jpg ad52f8815ecb44d68df5b261d95c9e0f_9366/DAD_CAP_TONAL_LOGO_Black_KA7187_27_model.jpg 8f3dce48b93848d6a4461a2d1929527b_9366/DAD_CAP_TONAL_LOGO_Black_KA7187_28_model_hover.jpg",
      "KQ6694|Aurora Coffee|9392065b2014436698e49e63254f54f7_9366/DAD_CAP_TONAL_LOGO_Brown_KQ6694_01_00_standard.jpg b008dedb39f64c019bebbe1b64a633b9_9366/DAD_CAP_TONAL_LOGO_Brown_KQ6694_02_standard_hover.jpg 27276b7fa4cc4df9a4b8271ca91af676_9366/DAD_CAP_TONAL_LOGO_Brown_KQ6694_41_detail.jpg",
      "KT4754|Frozen Purple|8719473ab02d47dfb2518dfab96c180c_9366/DAD_CAP_TONAL_LOGO_Purple_KT4754_01_00_standard.jpg 7a7bb690121c4c7e82024ff02997d35c_9366/DAD_CAP_TONAL_LOGO_Purple_KT4754_02_standard_hover.jpg 278e2bb038614aa6ab7e826829c82622_9366/DAD_CAP_TONAL_LOGO_Purple_KT4754_41_detail.jpg",
    ],
  },
  {
    name: "Motion Duffel Bag Medium", aud: "unisex", cat: "Bags", price: 700, was: null, sizes: "One size", uk: true,
    desc: "Medium duffel for the gym or a weekend away, with a shoulder strap.",
    v: [
      "KU5182|Black / White|2bb72c31b6b24520aa899e445fb42fbd_9366/MOTION_DUFFEL_BAG_MEDIUM_Black_KU5182_01_00_standard.jpg 4248de1a447b404c9e0cfd8f6e2808a6_9366/MOTION_DUFFEL_BAG_MEDIUM_Black_KU5182_02_standard.jpg d6de2834c85d4aefbe692c2d5a81289d_9366/MOTION_DUFFEL_BAG_MEDIUM_Black_KU5182_04_standard_hover.jpg",
      "KG8001|Aurora Coffee|0bf6fbaecfcb47e587b848fcda4c0fca_9366/MOTION_DUFFEL_BAG_MEDIUM_Brown_KG8001_01_00_standard.jpg b58d02a9659a41c28990b6922154ccf3_9366/MOTION_DUFFEL_BAG_MEDIUM_Brown_KG8001_27_model.jpg 3d1c349409d0479eb4a48382645475a0_9366/MOTION_DUFFEL_BAG_MEDIUM_Brown_KG8001_28_model_hover.jpg",
      "KU5184|Silver Dawn / Anodized Violet Tint|745a31b6db3e40859229996ad9b99664_9366/MOTION_DUFFEL_BAG_MEDIUM_Purple_KU5184_01_00_standard.jpg 5c6da28f5fe641999dda1258690302dd_9366/MOTION_DUFFEL_BAG_MEDIUM_Purple_KU5184_02_standard.jpg 9a3b1d0d09e94aa79350a08668a64f8d_9366/MOTION_DUFFEL_BAG_MEDIUM_Purple_KU5184_04_standard.jpg",
    ],
  },
  {
    name: "Motion Croissant Bag Extra Small", aud: "women", cat: "Bags", price: 400, was: null, sizes: "One size", uk: true,
    desc: "Small crescent shoulder bag for phone, keys and cards.",
    v: [
      "KT3140|Black / White|e24bf0f1eb2c40709e122496ef3832ae_9366/MOTION_CROISSANT_BAG_EXTRA_SMALL_Black_KT3140_01_00_standard.jpg 39039cdf96854582b3691f6c11cedf7b_9366/MOTION_CROISSANT_BAG_EXTRA_SMALL_Black_KT3140_02_standard.jpg bc898a1fa42f491bbf25c6d328cca1fe_9366/MOTION_CROISSANT_BAG_EXTRA_SMALL_Black_KT3140_04_standard.jpg",
      "KG8006|Aurora Coffee|7f93f5574654425a8f48b2a83e052a5f_9366/MOTION_CROISSANT_BAG_EXTRA_SMALL_Brown_KG8006_01_00_standard.jpg 6d33de8dfbbe42e38218407dc52f9aff_9366/MOTION_CROISSANT_BAG_EXTRA_SMALL_Brown_KG8006_02_standard.jpg 33ed16947146402b8a2bfe7658df1493_9366/MOTION_CROISSANT_BAG_EXTRA_SMALL_Brown_KG8006_04_standard.jpg",
    ],
  },
  {
    name: "Sport Bag", aud: "unisex", cat: "Bags", price: 400, was: null, sizes: "One size", uk: true,
    desc: "Compact sports bag with a zip main compartment and adjustable strap.",
    v: [
      "JE3223|Black / Silver Metallic|0158932309544fdc8bab136c00d5aee0_9366/Sport_Bag_Black_JE3223_01_00_standard.jpg 32309e337d034ea2bd6752bf909f7e83_9366/Sport_Bag_Black_JE3223_27_model.jpg 956cf24716714994933c595761396bfb_9366/Sport_Bag_Black_JE3223_28_model.jpg",
    ],
  },
  {
    name: "Zebra Crew Socks (3 pairs)", aud: "unisex", cat: "Socks", price: 200, was: null, sizes: "37-39,40-42,43-45", uk: true,
    desc: "Three pairs of crew socks with a zebra-stripe pattern.",
    v: [
      "LI9753|Aurora Coffee / Black|6fc71170cbd84d31be950f9a4baebba6_9366/ZEBRA_CREW_SOCKS_3_PAIR_PACK_Brown_LI9753_01_01_00_standard.jpg 2652f298f6b94b30bb53009e50cad212_9366/ZEBRA_CREW_SOCKS_3_PAIR_PACK_Brown_LI9753_02_standard_hover.jpg cdd324be5b6d47d799e9f632b563ed1f_9366/ZEBRA_CREW_SOCKS_3_PAIR_PACK_Brown_LI9753_41_detail_hover.jpg",
      "LI9740|Off White / Grey Four|87ab18d21bd0490fb82d4229dcc570b8_9366/ZEBRA_CREW_SOCKS_3_PAIR_PACK_White_LI9740_01_01_00_standard.jpg 308fc966e7674e2a9eeb939d76011aed_9366/ZEBRA_CREW_SOCKS_3_PAIR_PACK_White_LI9740_02_standard_hover.jpg 62c0e9909f024100bd899977af812f92_9366/ZEBRA_CREW_SOCKS_3_PAIR_PACK_White_LI9740_41_detail_hover.jpg",
    ],
  },
  {
    name: "Cushioned Crew Socks (6 pairs)", aud: "unisex", cat: "Socks", price: 280, was: null, sizes: "37-39,40-42,43-45,46-48", uk: true,
    desc: "Six pairs of cushioned crew socks for training and every day.",
    v: [
      "KE5499|Black / Black / White|e02ed3caf811453e84e930cf99ca1583_9366/CUSHIONED_CREW_SOCKS_6_PAIR_PACK_Black_KE5499_01_01_00_standard.jpg 5b8ce10be4014695b6cce7f7ad6cc3db_9366/CUSHIONED_CREW_SOCKS_6_PAIR_PACK_Black_KE5499_41_detail_hover.jpg b23c5209414e4fd3b94ff16406493720_9366/CUSHIONED_CREW_SOCKS_6_PAIR_PACK_Black_KE5499_42_detail.jpg",
      "KE5498|White / White / Black|8473b0f840fa457691679b6777d5cb3b_9366/CUSHIONED_CREW_SOCKS_6_PAIR_PACK_White_KE5498_01_01_00_standard.jpg 97d26693ecd540a6bbb589dd76385341_9366/CUSHIONED_CREW_SOCKS_6_PAIR_PACK_White_KE5498_41_detail_hover.jpg 1926ec80915c46589b021c35327ea16b_9366/CUSHIONED_CREW_SOCKS_6_PAIR_PACK_White_KE5498_42_detail.jpg",
    ],
  },
  {
    name: "Polka Dot Crew Socks (3 pairs)", aud: "unisex", cat: "Socks", price: 200, was: null, sizes: "37-39,40-42,43-45", uk: true,
    desc: "Three pairs of crew socks with a polka-dot pattern.",
    v: [
      "LH9432|Off White / Black|98a3793a50a3446eac50a69b0d9f26fe_9366/POLKA_DOT_CREW_SOCKS_3_PAIRS_White_LH9432_01_01_00_standard.jpg 240ebc719540479295a2345e531d5c12_9366/POLKA_DOT_CREW_SOCKS_3_PAIRS_White_LH9432_02_standard_hover.jpg 3fc82cd1c3424425b428bf26be5b90d2_9366/POLKA_DOT_CREW_SOCKS_3_PAIRS_White_LH9432_41_detail.jpg",
      "LI0690|St Tropic Bloom / Aurora Coffee / White|51fc40aa1c754de683f85175ec31fdad_9366/POLKA_DOT_CREW_SOCKS_3_PAIRS_Pink_LI0690_01_01_00_standard.jpg 78759c56e4fe4b28b78f83f3e5861b79_9366/POLKA_DOT_CREW_SOCKS_3_PAIRS_Pink_LI0690_02_standard_hover.jpg 7126452247fd4c9ca2e3ff8e9b88e167_9366/POLKA_DOT_CREW_SOCKS_3_PAIRS_Pink_LI0690_41_detail.jpg",
    ],
  },
];
