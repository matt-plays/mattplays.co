"use client";

import { useRef, useState, type FormEvent } from "react";
import Button from "@/components/Button";
import Checkbox, { Chip } from "@/components/Checkbox";
import { useCopy } from "@/components/copy/CopyProvider";
import CopyLink from "@/components/CopyLink";
import LineField from "@/components/LineField";
import { EMAIL, NEWSLETTER_ACTION } from "@/components/SiteLinks";
import { NEEDS, asMail, readMessage, type ContactErrors, type ContactMessage } from "@/lib/contact";

/**
 * The contact page's form.
 *
 * Four line fields in two columns, a row of chips for what is wanted, one
 * more line for the note itself (it grows as it is written), the newsletter,
 * and Send.
 *
 *   send     the note is checked here first, so a missing name is said at
 *            the field, and the first field with something wrong takes the
 *            focus. Then it is posted to /api/contact
 *   sent     the form gives way to a thank-you
 *   failed   the form stays as written, and under it is the same note ready
 *            to open in the visitor's own mail app. Until a service is wired
 *            up to carry notes (lib/contact, deliver) this is what happens
 *            every time
 *
 * Ticking the newsletter posts the address to the same Kit form the footer
 * uses, once, when the note is sent.
 */

type Status = "idle" | "sending" | "sent" | "failed";

export default function ContactForm() {
  /* Four of the form's lines are site copy: the two a visitor reads before
     writing and the two under it. The field labels and what the form says
     after sending are not -- they are the form's own working parts. */
  const copy = useCopy();
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [note, setNote] = useState<ContactMessage | null>(null);
  const subscribed = useRef(false);

  const show = (found: ContactErrors) => {
    setErrors(found);
    const first = (["name", "email", "message"] as const).find((field) => found[field]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const data = new FormData(event.currentTarget);
    const raw = { ...Object.fromEntries(data), needs: data.getAll("needs") };
    const { message, errors: found } = readMessage(raw);
    if (Object.keys(found).length) return show(found);

    setErrors({});
    setNote(message);
    setStatus("sending");

    if (data.get("newsletter") && !subscribed.current) {
      subscribed.current = true;
      const signup = new FormData();
      signup.set("email_address", message.email);
      /* Kit answers with a page, not with anything this can read. */
      fetch(NEWSLETTER_ACTION, { method: "POST", mode: "no-cors", body: signup }).catch(() => {
        subscribed.current = false;
      });
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(raw),
      });
      if (response.ok) return setStatus("sent");
      if (response.status === 422) {
        const answer = (await response.json()) as { errors?: ContactErrors };
        setStatus("idle");
        return show(answer.errors ?? {});
      }
      setStatus("failed");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") {
    return (
      <div className="contact-form contact-form--sent" role="status">
        <p className="site-title-sm contact-form__thanks">
          Got it{note?.name ? `, ${note.name.split(/\s+/)[0]}` : ""}. Thanks for writing.
        </p>
        <p className="site-body-sm contact-form__after">
          Your note&rsquo;s in my inbox. I&rsquo;ll write back soon &mdash; in the meantime, there&rsquo;s
          plenty of work to poke around in.
        </p>
        <Button href="/work" variant="outline" arrow>
          See the work
        </Button>
      </div>
    );
  }

  const mail = note ? asMail(note) : null;
  const sending = status === "sending";

  return (
    <form ref={form} className="contact-form" id="form" noValidate onSubmit={submit} aria-busy={sending}>
      <div className="contact-form__fields">
        <LineField label="Name" name="name" autoComplete="name" required error={errors.name} />
        <LineField
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="off"
          spellCheck={false}
          required
          error={errors.email}
        />
        <LineField label="Company" name="company" autoComplete="organization" optional />
        <LineField label="How&rsquo;d you find me?" name="found" optional />
      </div>

      <fieldset className="contact-form__needs">
        <legend className="site-label contact-form__legend">{copy.span("contact_form_legend")}</legend>
        <div className="contact-form__chips">
          {NEEDS.map((need) => (
            <Chip key={need} name="needs" value={need}>
              {need}
            </Chip>
          ))}
        </div>
      </fieldset>

      <LineField multiline label="What are you making?" name="message" required error={errors.message} />

      <Checkbox name="newsletter">{copy.t("contact_form_newsletter")}</Checkbox>

      {/* For machines that fill in every field they find. */}
      <div className="contact-form__trap" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="contact-form__send">
        <Button type="submit" disabled={sending}>
          {sending ? "Sending…" : copy.t("contact_form_send")}
        </Button>
        <p className="site-label contact-form__note" {...copy.e("contact_form_note")}>
          {copy.t("contact_form_note")}
        </p>
      </div>

      {status === "failed" && mail ? (
        <div className="contact-form__fallback" role="alert">
          <p className="site-body-sm">
            That didn&rsquo;t send &mdash; the hiccup&rsquo;s on my end, not yours. Your note&rsquo;s
            still here: open it in your mail app, or copy my address and write to me directly.
          </p>
          <div className="contact-form__fallback-actions">
            <Button
              href={`mailto:${EMAIL}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}`}
              variant="outline"
              arrow
            >
              Open in mail app
            </Button>
            <CopyLink value={EMAIL} href={`mailto:${EMAIL}`} className="site-label">
              {EMAIL}
            </CopyLink>
          </div>
        </div>
      ) : null}
    </form>
  );
}
