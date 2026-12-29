import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicSupabaseKey, getPublicSupabaseUrl } from "@/lib/supabase/env";

const PUBLIC_ADMIN_AUTH_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
]);

/**
 * Next.js 16 Proxy:
 * 1. Refreshes Supabase SSR auth sessions on active requests.
 * 2. Protects all private `/admin/*` routes at the edge before page render,
 *    redirecting unauthenticated visitors cleanly to `/admin/login`.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next({ request });

  const url = getPublicSupabaseUrl();
  const key = getPublicSupabaseKey();

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isPublicAuthPage = PUBLIC_ADMIN_AUTH_PATHS.has(pathname);

  // If Supabase is not configured yet, protect private /admin routes by redirecting to /admin/login
  if (!url || !key) {
    if (isAdminRoute && !isPublicAuthPage) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isAdminRoute && !isPublicAuthPage && !user) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/admin" && user) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
