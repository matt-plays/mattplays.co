import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, draftMode } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * Edit mode: who is allowed to change the copy from the page itself.
 *
 * The site has no accounts and wants none, so this is one shared secret,
 * EDIT_SECRET, known to the deployment and to Matt. Presenting it once --
 * `?edit=<secret>` on any page, which middleware.ts hands to /api/edit --
 * buys a session: Next's draft mode, so the page is rendered for this
 * request rather than served from the build, and a cookie that says the
 * holder is the editor.
 *
 * Two cookies because they answer two questions. Draft mode's own cookie is
 * what lets a static page be dynamic for one visitor; it says nothing about
 * who they are, and it is only ever switched on by the route that has just
 * checked the secret. The edit cookie is the identity. It is not the secret:
 * it is an HMAC of a fixed label under the secret, so it proves the secret
 * was presented without ever storing it in a browser, and changing the
 * secret ends every session at once.
 *
 * Everything that writes checks the edit cookie again, on the server, and
 * checks that the request came from this site (same-origin), so a page
 * elsewhere cannot spend the session on the editor's behalf.
 *
 * Without EDIT_SECRET -- or without SANITY_API_WRITE_TOKEN, since an editor
 * that cannot save is a trap -- none of this exists: /api/edit answers 404,
 * `isEditing()` is false, and the site is exactly the site.
 *
 * Server only. Nothing here may be imported by a client component.
 */

export const EDIT_COOKIE = "mp-edit";
/** How long a session lasts before the secret has to be shown again. */
export const EDIT_SESSION_SECONDS = 60 * 60 * 12;

/* Short enough to guess is the same as not set. */
const SHORTEST_SECRET = 24;

function editSecret(): string | null {
  const secret = process.env.EDIT_SECRET?.trim();
  return secret && secret.length >= SHORTEST_SECRET ? secret : null;
}

/** Whether this deployment can be edited from the page at all. */
export function canEdit(): boolean {
  return Boolean(editSecret() && process.env.SANITY_API_WRITE_TOKEN);
}

/* Compared as digests so the two buffers are always one length, which is
   what timingSafeEqual asks for, and so the comparison takes the same time
   whatever was offered. */
function same(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

/** Is this the secret? What /api/edit asks of `?key=`. */
export function keyMatches(key: string | null | undefined): boolean {
  const secret = editSecret();
  return Boolean(secret && key && same(key, secret));
}

/** What the edit cookie holds for as long as the secret is what it is. */
export function sessionValue(): string | null {
  const secret = editSecret();
  return secret ? createHmac("sha256", secret).update("mp-edit/session/v1").digest("hex") : null;
}

export function sessionMatches(value: string | null | undefined): boolean {
  const expected = sessionValue();
  return Boolean(expected && value && same(value, expected));
}

/**
 * Is this request the editor's, on a page?
 *
 * Draft mode is asked first and the cookie only if it is on. That order is
 * the point: `draftMode().isEnabled` does not make a page dynamic and
 * `cookies()` does, so a page built ahead of time never reaches the second
 * call and stays static for everyone who is not editing.
 */
export async function isEditing(): Promise<boolean> {
  if (!canEdit()) return false;
  try {
    const draft = await draftMode();
    if (!draft.isEnabled) return false;
    const jar = await cookies();
    return sessionMatches(jar.get(EDIT_COOKIE)?.value);
  } catch {
    // Called where there is no request to ask (a script, a build step).
    return false;
  }
}

/**
 * The check every writing route makes. Null means go ahead; anything else is
 * the reason not to, and deliberately says very little.
 */
export function refusal(request: NextRequest): { status: number; message: string } | null {
  if (!canEdit()) return { status: 404, message: "Not found" };
  if (!sessionMatches(request.cookies.get(EDIT_COOKIE)?.value)) {
    return { status: 401, message: "Not editing. Open a page with ?edit=<key> first." };
  }
  if (request.method !== "GET") {
    /* Same-origin only. The cookie is SameSite=Lax, which already keeps it
       off a cross-site POST; this is the second lock on the same door. */
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    let from: string | null = null;
    try {
      from = origin ? new URL(origin).host : null;
    } catch {
      from = null;
    }
    if (!from || !host || from !== host) return { status: 403, message: "Wrong origin" };
  }
  return null;
}

/** Only ever send the browser to a path on this site. */
export function safePath(to: string | null | undefined): string {
  if (!to || !to.startsWith("/") || to.startsWith("//") || to.includes("\\")) return "/";
  return to;
}
