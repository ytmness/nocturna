import { NextResponse, type NextRequest } from "next/server";

/**
 * Redirects 308 de aftermovies con nombres de archivo históricos.
 * Las claves conservan el path viejo (bookmarks / embeds) → archivo renombrado.
 */
const RENAMED_ASSETS: Record<string, string> = {
  "/assets/SOMNUS VIVA BRUNCH 2.0.mp4": "/assets/VIVA BRUNCH 2.0.mp4",
  "/assets/SOMNUS 30-08-25 AFTERMOVIE 2.0.mp4": "/assets/30-08-25 AFTERMOVIE 2.0.mp4",
  "/assets/SOMNYS BLACKOUTorBLACKOUT.mp4": "/assets/BLACKOUTorBLACKOUT.mp4",
  "/assets/PANORAMA SOMNUSNIGHTS AFTERMOVIE 4.0.mp4": "/assets/PANORAMA AFTERMOVIE 4.0.mp4",
};

function publicOrigin(request: NextRequest): string {
  const xfHost = request.headers.get("x-forwarded-host");
  const xfProto = request.headers.get("x-forwarded-proto");
  if (xfHost) {
    return `${xfProto ?? "https"}://${xfHost.split(",")[0].trim()}`;
  }

  const host = request.headers.get("host") ?? "";
  const isLocal = /^localhost(:|$)/i.test(host) || /^127\.0\.0\.1(:|$)/.test(host);
  if (host && !isLocal) {
    const proto = request.nextUrl.protocol.replace(":", "") || "http";
    return `${proto}://${host}`;
  }

  const app = process.env.NEXT_PUBLIC_APP_URL || process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  if (app) return app.replace(/\/$/, "");
  return request.nextUrl.origin;
}

export function middleware(request: NextRequest) {
  const pathname = decodeURIComponent(request.nextUrl.pathname);
  const dest = RENAMED_ASSETS[pathname];
  if (!dest) return NextResponse.next();

  const url = new URL(publicOrigin(request));
  url.pathname = dest;
  url.search = request.nextUrl.search;
  const response = NextResponse.redirect(url, 308);
  response.headers.set("Cache-Control", "public, max-age=3600");
  return response;
}

export const config = {
  matcher: ["/assets/:path*"],
};
