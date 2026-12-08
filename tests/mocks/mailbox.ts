import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Emails "sent" through the Resend mock. The Next.js server writes them as
 * JSON files and Playwright specs read them, since the two run in separate
 * processes.
 */
export const MAILBOX_DIR = path.resolve(process.cwd(), "test-results", ".mailbox");

export type Mail = {
  id: string;
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
  /** Every `href` in the HTML body, in order */
  links: string[];
  sentAt: string;
};

const unescapeHtml = (value: string) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Stores one email and returns its id. */
export async function deliverMail(email: {
  from: string;
  to: string[] | string;
  subject: string;
  html?: string;
  text?: string;
}): Promise<string> {
  const sentAt = new Date().toISOString();
  const id = `mail_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const html = email.html ?? "";
  const mail: Mail = {
    id,
    from: email.from,
    to: Array.isArray(email.to) ? email.to : [email.to],
    subject: email.subject,
    html,
    text: email.text ?? "",
    links: [...html.matchAll(/href="([^"]+)"/g)].map((m) => unescapeHtml(m[1])),
    sentAt,
  };
  await mkdir(MAILBOX_DIR, { recursive: true });
  await writeFile(path.join(MAILBOX_DIR, `${id}.json`), JSON.stringify(mail, null, 2));
  return id;
}

/** Every stored email, oldest first. */
export async function readMailbox(): Promise<Mail[]> {
  const files = await readdir(MAILBOX_DIR).catch(() => [] as string[]);
  const mails = await Promise.all(
    files
      .filter((f) => f.endsWith(".json"))
      .map(async (f) => JSON.parse(await readFile(path.join(MAILBOX_DIR, f), "utf8")) as Mail)
  );
  return mails.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
}

/**
 * Waits for the newest email to `to` whose subject contains `subject`.
 * Polls because the app sends auth emails without awaiting them.
 */
export async function waitForMail(
  to: string,
  subject: string,
  timeoutMs = 15_000
): Promise<Mail> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const mail = (await readMailbox())
      .reverse()
      .find((m) => m.to.includes(to) && m.subject.includes(subject));
    if (mail) return mail;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No email to ${to} with subject containing "${subject}" within ${timeoutMs} ms`);
}
