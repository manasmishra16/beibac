import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { getSocialOAuthStatuses, signOAuthState } from "@/lib/growth/helpers";
import { SITE_URL } from "@/lib/seo";

/**
 * Official OAuth 2.0 Initiation Endpoint for Meta (Instagram Graph API) & LinkedIn.
 * Never collects passwords. Strictly validates server-side environment configuration
 * and returns honest CONFIGURATION_REQUIRED diagnostics when app credentials or
 * platform review approvals are pending.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
  }

  const { provider } = await context.params;
  const key = provider.toUpperCase();
  const statuses = getSocialOAuthStatuses();

  if (key === "INSTAGRAM" || key === "META_INSTAGRAM") {
    const meta = statuses.find((s) => s.provider === "META_INSTAGRAM")!;
    if (!meta.configured) {
      return NextResponse.json(
        {
          ok: false,
          code: "CONFIGURATION_REQUIRED",
          provider: "META_INSTAGRAM",
          message:
            "Meta Instagram Graph API credentials are not configured on this server. Complete Meta App setup and add the required server-side environment variables.",
          missingEnvVars: meta.missingEnvVars,
          requiredScopes: meta.requiredScopes,
          setupDocsUrl: meta.setupDocsUrl,
          notes: meta.notes,
        },
        { status: 501 }
      );
    }

    const state = signOAuthState(`meta:${session.userId}:${Date.now()}`);
    const redirectUri = process.env.META_OAUTH_REDIRECT_URI || `${SITE_URL}/api/admin/growth/oauth/instagram/callback`;
    const authUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
    authUrl.searchParams.set("client_id", process.env.META_APP_ID!);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", meta.requiredScopes.join(","));
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("state", state);

    const res = NextResponse.json({ ok: true, provider: "META_INSTAGRAM", authorizationUrl: authUrl.toString() });
    res.cookies.set("beibac_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/",
    });
    return res;
  }

  if (key === "LINKEDIN") {
    const li = statuses.find((s) => s.provider === "LINKEDIN")!;
    if (!li.configured) {
      return NextResponse.json(
        {
          ok: false,
          code: "CONFIGURATION_REQUIRED",
          provider: "LINKEDIN",
          message:
            "LinkedIn Marketing API credentials are not configured on this server. Register a LinkedIn App for BEIBAC and configure server-side environment variables.",
          missingEnvVars: li.missingEnvVars,
          requiredScopes: li.requiredScopes,
          setupDocsUrl: li.setupDocsUrl,
          notes: li.notes,
        },
        { status: 501 }
      );
    }

    const state = signOAuthState(`linkedin:${session.userId}:${Date.now()}`);
    const redirectUri = process.env.LINKEDIN_OAUTH_REDIRECT_URI || `${SITE_URL}/api/admin/growth/oauth/linkedin/callback`;
    const authUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", process.env.LINKEDIN_CLIENT_ID!);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", li.requiredScopes.join(" "));
    authUrl.searchParams.set("state", state);

    const res = NextResponse.json({ ok: true, provider: "LINKEDIN", authorizationUrl: authUrl.toString() });
    res.cookies.set("beibac_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/",
    });
    return res;
  }

  return NextResponse.json(
    { ok: false, code: "UNSUPPORTED_PROVIDER", message: `OAuth provider "${provider}" is not supported yet.` },
    { status: 400 }
  );
}
