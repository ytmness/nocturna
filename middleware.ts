import { NextResponse, type NextRequest } from "next/server";

/** Rutas viejas de aftermovies que llevaban Somnus en el nombre de archivo. */
const RENAMED_ASSETS: Record<string, string> = {
  "/assets/SOMNUS VIVA BRUNCH 2.0.mp4": "/assets/VIVA BRUNCH 2.0.mp4",
  "/assets/SOMNUS 30-08-25 AFTERMOVIE 2.0.mp4": "/assets/30-08-25 AFTERMOVIE 2.0.mp4",
  "/assets/SOMNYS BLACKOUTorBLACKOUT.mp4": "/assets/BLACKOUTorBLACKOUT.mp4",
  "/assets/PANORAMA SOMNUSNIGHTS AFTERMOVIE 4.0.mp4": "/assets/PANORAMA AFTERMOVIE 4.0.mp4",
};

export function middleware(request: NextRequest) {
  const pathname = decodeURIComponent(request.nextUrl.pathname);
  const dest = RENAMED_ASSETS[pathname];
  if (!dest) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = dest;
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ["/assets/:path*"],
};
