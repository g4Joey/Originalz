import { NextResponse, type NextRequest } from "next/server";

// Custom domains: DOMAIN_MAP={"originalz.com.gh":"originalz"}
//   originalz.com.gh/        → /originalz
//   originalz.com.gh/p/<id>  → /originalz/p/<id>
//   originalz.com.gh/admin   → /admin (not rewritten, nor is /platform)
// Only hosts listed in DOMAIN_MAP are rewritten, so a forged Host header can't pick a store.
let domainMap: Record<string, string> = {};
try {
  domainMap = JSON.parse(process.env.DOMAIN_MAP || "{}");
} catch {
  domainMap = {};
}

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").split(":")[0].replace(/^www\./, "");
  const slug = domainMap[host];
  const path = req.nextUrl.pathname;
  if (!slug || path === `/${slug}` || path.startsWith(`/${slug}/`) || path === "/admin" || path.startsWith("/admin/") || path === "/platform" || path.startsWith("/platform/")) {
    return NextResponse.next();
  }
  const url = req.nextUrl.clone();
  url.pathname = `/${slug}${path === "/" ? "" : path}`;
  return NextResponse.rewrite(url);
}

// Skip API routes, Next.js assets and files with an extension.
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
