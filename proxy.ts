import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// The site moved from igospel.com.ng to igospel.ng. Hosts such as Render serve
// every custom domain as a copy of the site, so the old domain is redirected
// here, in the app, whatever the host.
const MAIN_HOST = "igospel.ng";
const OLD_HOSTS = new Set(["igospel.com.ng", "www.igospel.com.ng"]);

function requestHost(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0];
  const host = forwarded || request.headers.get("host") || request.nextUrl.host;
  return host.trim().toLowerCase().replace(/:\d+$/, "");
}

export function proxy(request: NextRequest) {
  if (OLD_HOSTS.has(requestHost(request))) {
    const { pathname, search } = request.nextUrl;
    const target = `https://${MAIN_HOST}${pathname}${search}`;
    // 301 for page visits; 308 keeps the method and body for anything else
    // (e.g. a POST to /api/revalidate).
    const status = ["GET", "HEAD"].includes(request.method) ? 301 : 308;
    return NextResponse.redirect(target, status);
  }

  const refreshToken = request.cookies.get("refresh_token");
  const { pathname } = request.nextUrl;

  // Protect dashboard routes
  if (pathname.startsWith("/dashboard")) {
    if (!refreshToken) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // Redirect authenticated users away from login page
  if (["/login", "/signup"].includes(pathname) && refreshToken) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Every page (for the old-domain redirect), but not build assets or images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
