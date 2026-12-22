import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { type NextRequest, NextResponse } from "next/server";
import { ensureSiteCopy } from "@/lib/copy/seed";
import {
  EDIT_COOKIE,
  EDIT_SESSION_SECONDS,
  canEdit,
  keyMatches,
  safePath,
  sessionMatches,
  sessionValue,
} from "@/lib/edit/session";

export const dynamic = "force-dynamic";

/**
 * The way into edit mode, and the way out.
 *
 *   /api/edit?key=<EDIT_SECRET>&to=/work/our-wedding     in
 *   /api/edit?exit=1&to=/work/our-wedding                out
 *
 * Nobody types these. A page is opened with `?edit=<key>` (or `?edit=off`)
 * and middleware.ts sends the request here, because switching draft mode on
 * is something only a route handler can do.
 *
 * In: the key is checked, draft mode goes on, the edit cookie is set, and
 * the browser is sent back to the page with the key gone from the address.
 * A session that is still good needs no key, so `?edit=1` is enough for the
 * rest of the day.
 *
 * It is also the moment the Site copy document is made, if it never has
 * been: as a draft, holding what the site already says, so that the Studio
 * shows the real copy and the lists on the page have rows that can be
 * addressed (lib/copy/seed.ts). That is asked every time someone comes in
 * this way, which is a few times a day at most and one read when there is
 * nothing to do.
 *
 * A wrong key gets the same 404 as a deployment with no editor at all:
 * there is nothing here to find.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const to = safePath(params.get("to"));
  const jar = await cookies();
  const draft = await draftMode();

  if (params.has("exit")) {
    draft.disable();
    jar.delete(EDIT_COOKIE);
    redirect(to);
  }

  const session = sessionValue();
  const known = sessionMatches(jar.get(EDIT_COOKIE)?.value);
  if (!canEdit() || !session || !(known || keyMatches(params.get("key")))) {
    return new NextResponse("Not found", { status: 404 });
  }

  await ensureSiteCopy();

  draft.enable();
  jar.set(EDIT_COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: EDIT_SESSION_SECONDS,
  });
  redirect(to);
}
