---
page: Register
route: /register
root: ../../../../README.md
related:
  - "../login/README.md"
---

# Register

**Route / access:** `/register`, linked from the login form when email signup is configured.
**Part of:** [Project root README](../../../../README.md)

## Purpose

Creates an account with username, email and password. The account stays locked until the emailed verification link is opened.

## What the user sees

The same frame as [Login](../login/README.md): a form tile titled "Create your Maven account" with username, email, password and confirm password fields, the Turnstile check when configured, the required terms consent and a "Create account" button, plus the capability bento from `lg` up. After submitting, the tile switches to "Check your inbox" with a resend button on a 60 second cooldown.

## States & feedback

Field errors come from the shared zod schemas (and "This username is taken" from the server); form errors cover terms, captcha and rate limits. When email is not configured, the tile says signup is closed. A signed-in visitor is redirected to `/chat`.

## Flow

The verification link signs the user in and lands on [Login](../login/README.md), which shows the outcome.
