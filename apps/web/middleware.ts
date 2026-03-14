import { type NextRequest, NextResponse } from "next/server";

const protectedPaths = ["/home", "/analytics", "/profile"];
const authPaths = ["/sign-in", "/sign-up"];

function hasSessionToken(request: NextRequest): boolean {
  // better-auth uses "better-auth.session_token" cookie by default
  return (
    request.cookies.has("better-auth.session_token") ||
    request.cookies.has("__Secure-better-auth.session_token")
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthenticated = hasSessionToken(request);

  // Redirect unauthenticated users away from protected pages
  if (protectedPaths.some((p) => pathname.startsWith(p)) && !isAuthenticated) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Redirect authenticated users away from auth pages
  if (authPaths.some((p) => pathname.startsWith(p)) && isAuthenticated) {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - api routes (/api/*)
     * - static files (/_next/static/*, /_next/image/*, /favicon.ico, etc.)
     * - public assets (icons, manifest, sw)
     */
    "/((?!api|_next/static|_next/image|favicon\\.ico|icons|manifest\\.json|sw\\.js|workbox-.*).*)",
  ],
};
