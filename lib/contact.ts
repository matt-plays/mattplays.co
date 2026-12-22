/**
 * A note sent from the contact page: what it is, what makes one acceptable,
 * and where it goes.
 */

/** What the form's "I'm looking for" offers. */
export const NEEDS = ["Brand identity", "Art direction", "Web design", "Something else"] as const;

export interface ContactMessage {
  name: string;
  email: string;
  company: string;
  found: string;
  needs: string[];
  message: string;
}

export type ContactErrors = Partial<Record<"name" | "email" | "message", string>>;

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/** A plain shape check: something, an @, something, a dot, something. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Read a submission, whatever was sent, into a message and what is wrong with it. */
export function readMessage(input: unknown): { message: ContactMessage; errors: ContactErrors } {
  const from = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const message: ContactMessage = {
    name: text(from.name, 120),
    email: text(from.email, 200),
    company: text(from.company, 160),
    found: text(from.found, 200),
    needs: Array.isArray(from.needs)
      ? from.needs.filter((need): need is string => (NEEDS as readonly string[]).includes(need as string))
      : [],
    message: text(from.message, 5000),
  };

  const errors: ContactErrors = {};
  if (!message.name) errors.name = "I’ll need a name to write back to.";
  if (!message.email) errors.email = "I’ll need an email to write back to.";
  else if (!EMAIL.test(message.email)) errors.email = "That doesn’t look like an email address.";
  if (!message.message) errors.message = "Tell me a little about what you’re making.";

  return { message, errors };
}

/** The note as an email would carry it: for the mail app, if the form cannot send. */
export function asMail(message: ContactMessage) {
  const lines = [
    message.message,
    "",
    `– ${message.name}${message.company ? `, ${message.company}` : ""}`,
    message.needs.length ? `Looking for: ${message.needs.join(", ")}` : "",
    message.found ? `Found you through: ${message.found}` : "",
  ].filter((line, i) => i < 3 || line);
  return {
    subject: `Hello from ${message.name || "your contact page"}`,
    body: lines.join("\n"),
  };
}

/**
 * Hand a note on to wherever notes go.
 *
 * NOT WIRED UP. Nothing is connected to carry a note yet: which service
 * sends it (and to which inbox) is still to be chosen. Until it is, this
 * says so, the route answers 503, and the form offers to open the note in
 * the visitor's own mail app instead, so nothing written is lost.
 */
export async function deliver(message: ContactMessage): Promise<"sent" | "unconfigured"> {
  void message;
  return "unconfigured";
}
