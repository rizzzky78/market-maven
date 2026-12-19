---
page: Login
route: /login
root: ../../../../README.md
related:
  - "../register/README.md"
  - "../forgot-password/page.tsx"
  - "../../(tos)/terms-of-service/README.md"
  - "../../(tos)/privacy-policy/README.md"
---

# Login

**Route / access:** `/login`. Signed-out visitors of `/`, `/chat`, `/history` and `/rate-app` are sent here by the proxy.
**Part of:** [Project root README](../../../../README.md)

## Purpose

Lets a visitor sign in to the chat app with a username, email or phone number and password, or with an OAuth provider configured on the server.

## What the user sees

A brand row, then a form tile titled "Sign in to Maven" centered in the viewport. From `lg` up, a small bento of what Maven does (search, compare, insight, recommendations) sits next to the form. The tile holds the identifier and password fields (with a "Forgot password?" link when email or WhatsApp reset is configured), the Turnstile check when a site key is set, the submit button, the OAuth buttons when providers are configured, the required terms consent, and a "Create an account" link when email signup is available.

## What the user can do

Sign in with credentials or an OAuth provider after accepting the terms, open the password reset, or go to signup.

## States & feedback

Inline form errors (terms not accepted, captcha missing, wrong credentials, rate limit, unverified email). `?error=...` from a failed verification link shows an error; `?reset=1` shows a "Password updated" notice. A signed-in visitor sees a redirect tile with a countdown bar and a "Continue now" link to `/chat`.

## Flow

On success the user is sent to the [Chat](../../chat/README.md) app.
