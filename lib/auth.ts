import { randomBytes } from "node:crypto";

import { betterAuth } from "better-auth";
import { google } from "better-auth/social-providers";

import { env } from "@/env";
import { isAllowedAccount, normaliseDomain } from "@/lib/gate/google";
import { siteUrl } from "@/lib/siteUrl";

/** How long a sign-in lasts, in seconds. */
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

/** Whether sign-in is set up. Local dev and previews run without the keys, and the gate is then simply closed. */
export const authConfigured = Boolean(env.AUTH_SECRET && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

const credentials = { clientId: env.GOOGLE_CLIENT_ID ?? "", clientSecret: env.GOOGLE_CLIENT_SECRET ?? "" };

/**
 * Google's own profile handling, with any Workspace domain let through (`hd: "*"`). The `hd` option compares the
 * domain character for character, and `fiú.ie` and `xn--fi-ska.ie` are the same domain, so the check that decides
 * who is one of us is `isAllowedAccount`, run below on the profile this returns.
 */
const googleProfile = google({ ...credentials, hd: "*" });

/**
 * Staff sign-in for the pre-launch gate, `/concepts` and `/dashboard`. There is no database: the session is an encrypted
 * cookie, so nothing is stored and signing out only clears it.
 */
export const auth = betterAuth({
  // Google needs the exact callback URL registered, so it is built on the site's one public origin.
  baseURL: siteUrl,
  // Unconfigured, a throwaway key keeps Better Auth from throwing "default secret" on every build and request; nothing can be signed in with it.
  secret: env.AUTH_SECRET ?? randomBytes(32).toString("base64"),
  session: { expiresIn: SESSION_MAX_AGE },
  advanced: { cookiePrefix: "fiu" },
  socialProviders: {
    google: {
      ...credentials,
      enabled: authConfigured,
      // Only a hint for Google's account picker; `getUserInfo` is what enforces the domain.
      hd: normaliseDomain(env.AUTH_ALLOWED_DOMAIN),
      async getUserInfo(token) {
        const profile = await googleProfile.getUserInfo(token);
        return profile && isAllowedAccount(profile.data, env.AUTH_ALLOWED_DOMAIN) ? profile : null;
      },
    },
  },
});

/** The signed-in staff session, or `null`. Never throws: anything unreadable is "not signed in". */
export async function getStaffSession(headers: Headers) {
  if (!authConfigured) return null;
  try {
    return await auth.api.getSession({ headers });
  } catch {
    return null;
  }
}

/** Whether the request carries a signed-in staff session. Never throws: anything unreadable is "not signed in". */
export async function hasStaffSession(headers: Headers): Promise<boolean> {
  return (await getStaffSession(headers)) !== null;
}
