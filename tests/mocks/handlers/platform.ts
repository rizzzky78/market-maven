import { http, HttpResponse } from "msw";
import { PIXEL_PNG } from "../fixtures/catalog";
import { deliverMail } from "../mailbox";

/**
 * Turnstile siteverify. Mirrors Cloudflare's published test secrets: `1x...`
 * always passes, `2x...` always fails, `3x...` reports a spent token.
 */
const turnstile = http.post(
  "https://challenges.cloudflare.com/turnstile/v0/siteverify",
  async ({ request }) => {
    const { secret = "" } = (await request.json()) as { secret?: string };
    const success = secret.startsWith("1x");
    return HttpResponse.json({
      success,
      "error-codes": success ? [] : [secret.startsWith("3x") ? "timeout-or-duplicate" : "invalid-input-response"],
      challenge_ts: new Date().toISOString(),
      hostname: "localhost",
    });
  }
);

/** Resend: accepts the email and drops it in the test mailbox. */
const resend = http.post("https://api.resend.com/emails", async ({ request }) => {
  if (!request.headers.get("authorization")?.startsWith("Bearer re_")) {
    return HttpResponse.json(
      { statusCode: 401, name: "validation_error", message: "API key is invalid" },
      { status: 401 }
    );
  }
  const email = (await request.json()) as {
    from: string;
    to: string[] | string;
    subject: string;
    html?: string;
    text?: string;
  };
  const id = await deliverMail(email);
  return HttpResponse.json({ id });
});

/** Cloudinary upload used by `/api/blur-data-url`. */
const cloudinary = http.post(
  /^https:\/\/api\.cloudinary\.com\/v1_1\/[^/]+\/image\/upload$/,
  ({ request }) => {
    const cloud = new URL(request.url).pathname.split("/")[2];
    const publicId = `maven-test/${Date.now()}`;
    return HttpResponse.json({
      public_id: publicId,
      version: 1,
      format: "png",
      width: 10,
      height: 10,
      resource_type: "image",
      secure_url: `https://res.cloudinary.com/${cloud}/image/upload/v1/${publicId}.png`,
    });
  }
);

/** Images the Next.js image optimizer fetches for remote `next/image` sources. */
const images = http.get(
  /^https:\/\/(images\.tokopedia\.net|service\.firecrawl\.dev|res\.cloudinary\.com|images\.unsplash\.com)\//,
  () =>
    new HttpResponse(PIXEL_PNG, {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000" },
    })
);

export const platformHandlers = [turnstile, resend, cloudinary, images];
