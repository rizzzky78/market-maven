---
page: Rate App
route: /rate-app
root: ../../README.md
related:
  - "../chat/README.md"
---

# Rate App

**Route / access:** `/rate-app` — a standalone feedback page for signed-in users, opened in a new tab from the sidebar.
**Part of:** [Project root README](../../README.md)

## Purpose

Collects star ratings and optional written feedback from users to support the developer's portfolio and professional growth.

## What the user sees

A page tile centered in the viewport, titled "Rate Maven", with a five-star picker. Selecting a star reveals a nested tile with the sentiment (from "Very Dissatisfied" to "Very Satisfied") and a short note about the developer's journey, plus an optional feedback field and a submit button. A hairline footer with a link back to Maven and the developer's GitHub sits below.

## What the user can do

Pick a 1–5 star rating, optionally write a comment, and submit the form.

## States & feedback

Submitting shows a "Submitting..." state on the button, and a failed request shows an inline error above it; after a successful submission the form is replaced by a "Thank you for your support" tile with a "Go back to App" button. If the user already submitted a rating previously (tracked via cookie), the thank-you card is shown immediately on page load.

## Flow

Reached from the sidebar. After submitting, users can return to [Chat](../chat/README.md). Ratings are stored through `/api/ratings`.
