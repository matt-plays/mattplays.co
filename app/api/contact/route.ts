import { type NextRequest, NextResponse } from "next/server";
import { deliver, readMessage } from "@/lib/contact";

/**
 * Where the contact form posts (components/ContactForm).
 *
 *   200  { ok: true }                the note was handed on
 *   422  { ok: false, errors }       something is missing or malformed
 *   503  { ok: false }               nothing is wired up to carry it yet
 *                                    (lib/contact, deliver)
 *
 * `website` is a field no person sees or fills in. A submission with
 * anything in it is thanked and dropped.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (body && typeof body === "object" && (body as { website?: unknown }).website) {
    return NextResponse.json({ ok: true });
  }

  const { message, errors } = readMessage(body);
  if (Object.keys(errors).length) {
    return NextResponse.json({ ok: false, errors }, { status: 422 });
  }

  try {
    const outcome = await deliver(message);
    if (outcome === "sent") return NextResponse.json({ ok: true });
    return NextResponse.json({ ok: false }, { status: 503 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
