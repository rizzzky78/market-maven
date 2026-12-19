---
page: Root
route: /
root: ../../README.md
related:
  - "chat/README.md"
  - "(auth)/login/README.md"
---

# Root

**Route / access:** `/`. Maven has no marketing site: `next.config.ts` redirects `/` to `/chat` (a temporary redirect, so browsers do not cache it).
**Part of:** [Project root README](../../README.md)

## Purpose

Sends every visitor straight into the product.

## What the user sees

Nothing of its own. A signed-in visitor lands in [Chat](chat/README.md); a signed-out visitor is sent on to [Login](<(auth)/login/README.md>) by `src/proxy.ts`, which guards `/chat`.

## Root layout

`layout.tsx` wraps every route: the Satoshi, Geist, Geist Mono, Khand and Array fonts, the theme provider, the toaster, and the inline palette script that applies the stored theme set before first paint. It also owns the site metadata (default title, the `%s | Maven AI` title template, description, keywords, Open Graph and Twitter card), so pages export only their own short `title`.
