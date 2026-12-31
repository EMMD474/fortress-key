// middleware.ts
//
// Two jobs, on every page and API request:
// 1. Send a strict Content-Security-Policy with a fresh nonce. A password
//    manager holds the unlocked Vault Key in page memory, so a single injected
//    script would be a total compromise. Next.js reads the nonce from the
//    request's CSP header and puts it on its own <script> tags.
// 2. Keep the old auth rule: every page except "/", /auth/*, /api/*, static
//    files and /images needs a signed-in session, else redirect to login.
import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const isDev = process.env.NODE_ENV !== "production";

// Cloudinary hosts used by the profile picture upload widget.
const CLOUDINARY_WIDGET = "https://upload-widget.cloudinary.com https://widget.cloudinary.com";

export function buildCsp(nonce: string): string {
  const directives = [
    "default-src 'self'",
    // 'strict-dynamic' lets scripts that Next.js loads with the nonce load
    // their own chunks. 'wasm-unsafe-eval' is needed for Argon2id (hash-wasm).
    // React's dev overlay needs 'unsafe-eval' in development only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    // Inline styles are used by Tailwind/framer-motion; they can't run code.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com https://i.pravatar.cc",
    "font-src 'self'",
    `connect-src 'self' https://api.cloudinary.com${isDev ? " ws:" : ""}`,
    `frame-src ${CLOUDINARY_WIDGET}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (!isDev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  return ["/auth", "/api", "/_next/static", "/_next/image", "/favicon.ico", "/images"].some(
    (prefix) => pathname.startsWith(prefix),
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!isPublicPath(pathname)) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const login = new URL("/auth/login", request.url);
      login.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(login);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Everything except build assets that never execute user-controlled code.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
