# Landing removal and chat redesign implementation plan

Scope: remove the marketing site so the app is the chat only, redirect `/` to the chat, and redesign every user-facing surface: a clean, centered chat column in the style of ChatGPT, with bento tiles for rich blocks.

Decisions taken (from open questions):

1. The landing page and the five blog routes (`/features`, `/cookbook`, `/reviews`, `/workflow`, `/dev-portfolio`) are deleted together with every component only they use. `/privacy-policy` and `/terms-of-service` stay because the register form links to them.
2. Bento is used for blocks, not for the shell. Assistant prose stays unboxed in a centered column with a max width, as in ChatGPT. Tiles are used for the empty-state suggestions, tool views, tool call cards, history, settings, share and auth.
3. Surfaces in scope: chat, composer, messages, tool views, sidebar, `/history`, `/chat/settings`, `/share`, auth pages, legal pages, every matching skeleton.
4. Messages keep their pattern (right-aligned user bubble, unboxed assistant prose) and get a visual refresh.

## Current state (curated from codebase)

Routing

- `src/app/page.tsx` renders `LandingPage` (`src/components/maven/landing-page.tsx`) and owns the site's only full metadata block (title, description, Open Graph, Twitter).
- `src/proxy.ts` guards `/chat/*`, `/history`, `/rate-app` and sends signed-out visitors to `/login`. `/` is not guarded.
- `next.config.ts` already has `redirects()` (`/settings/*` to `/chat/settings/*`).
- After login, `login-form.tsx` goes to `/chat`. Nothing in the app shell links to `/`; only `navigation-bar.tsx` does.

Landing-only code (candidates, each verified by grep before deletion)

- Routes: `src/app/(blog)/*` (5 pages and READMEs).
- Components: `landing-page`, `hero-section`, `agentic-showcase`, `snapshots-card`, `snapshots-section`, `features`, `cookbook`, `workflow`, `public-reviews`, `dev-portfolio`, `navigation-bar`, `footer`, plus helpers that only these import (`tracing-beam`, `shining-glass`, `animated-section`, `custom-tabs`, `ui/magnetic-wrapper`, `ui/autoplay-video`, `ui/stagger-text`, `components/scss/navbar-*`).
- Shared with the app, so they stay: `redirect-card` (login), `lens` (product search), `shared-content-footer`, `theme-menu`.
- `NavigationBar` and `Footer` are also used by `(tos)/*` and `share/page.tsx`, which need a replacement header and footer.
- Possible dead dependencies and assets once the landing page is gone: `lenis`, the Khand and Array fonts in `src/app/layout.tsx`, `public/showcase/*`.

Chat UI

- `main-chat.tsx`: header, scroll container (`useStickToBottom`), composer pinned below, an empty state with a greeting, composer and `QuickActionButton` pills, and a Flip of the composer on the first submit.
- `wide-view.tsx`: `conversationGridClass` keeps a 48rem column and lets `data-wide` tool views break out to 64rem on `lg`.
- `chat-panel.tsx` (490 lines): composer with a tools menu (Search, Related, Source), tool chips, model picker, rate limit and send or stop.
- Messages: `user-message.tsx` (bubble and attachment badges), `assistant-message.tsx` (prose, copy and feedback actions).
- Tool views go through `ui-mapper.tsx` and `view-renderer.tsx`: product search, product card, comparison, details, insight, recommendation, query enhancement and validation, user inquiry, related, extended, serper result, error, tool call card, and their stream and skeleton variants.
- Skeletons: `chat-skeleton.tsx`, `chat/c/[id]/loading.tsx`, `chat/settings/loading.tsx`, `ai-settings-skeleton.tsx`, plus one per tool view.

## Phase 0: design regulation

DESIGN.md changes go in first, because every later phase follows them.

- Section 1 principle 2 becomes "Edgeless shell, tiled blocks": the shell and the conversation stay edgeless; grouped content is shown as bento tiles.
- New section "Bento tiles":
  - A tile is `bg-card`, hairline `border`, `rounded-xl` (16px) for page tiles and `rounded-lg` (12px) inside the conversation, padding `p-4` or `p-5`, no shadow at rest.
  - Grid: `grid gap-3` (12px) in the conversation, `gap-4` on pages; columns 1 (base), 2 (`sm`), 3 or 4 (`lg`). Feature tiles span 2 columns or 2 rows; never more than one feature tile per grid.
  - Interactive tiles get a hover fill (`hover:bg-accent/50`), a visible focus ring and a minimum height of 44px.
  - Tiles never nest more than one level.
- Section 6: conversation column stays `max-w-3xl`; the empty state may use up to `max-w-3xl` for its suggestion grid.
- Section 4: remove the landing-only display faces (Khand, Array) if nothing else uses them.
- No new color tokens are planned. If one becomes necessary, it follows the token rule (every theme set, tailwind config, table, contrast script).

## Phase 1: remove the landing page

1. Delete `src/app/page.tsx`. Add `{ source: "/", destination: "/chat", permanent: false }` to `redirects()` in `next.config.ts`. It is a temporary redirect, so browsers do not cache it. Signed-out visitors then reach `/login` through the proxy.
2. Move the metadata (title template, description, Open Graph image, Twitter card) into `src/app/layout.tsx` so search and social previews keep working.
3. Delete `src/app/(blog)/` and every landing-only component and asset listed above, each only after grep shows no remaining importer.
4. Give `(tos)/*` and `share/page.tsx` a minimal header (Maven mark linking to `/chat`, `ThemeMenu` stays in the shared footer) and reuse `shared-content-footer`.
5. Remove dead dependencies with `bun remove` and drop unused fonts from the root layout.
6. Update `src/app/README.md`, `tests/e2e/*` and the unit tests that reference deleted routes. Add an e2e check: `/` goes to `/login` when signed out and to `/chat` when signed in.

## Phase 2: chat shell, ChatGPT style

- Header: 48 to 56px, sidebar trigger, chat title, and share as an icon button; the hairline appears only once the conversation is scrolled (kept).
- Conversation: a single centered `max-w-3xl` column with `px-4 md:px-6`; wide tool views keep the 64rem breakout.
- Empty state: a greeting, then the composer, then a bento grid of suggestions in place of the pill list. Each of 6 tiles has an icon, a short title, one line of context and a category label. The grid is 2 columns on mobile (4 tiles shown) and 3 on `sm` and up. The composer Flip on the first submit is kept.
- Composer: same structure, refined: one surface, larger touch targets on mobile, chips aligned to the toolbar row, the footnote kept.
- Scroll-to-latest button: same behavior, aligned to the column.
- Skeletons: `chat-skeleton.tsx` and `c/[id]/loading.tsx` mirror the new header, column and composer.

## Phase 3: messages

- User bubble: `bg-bubble-user`, `rounded-3xl` with a smaller bottom-right radius, 80% max width. Attachments become compact tiles above the bubble (thumbnail if available, title, a "Compare" or "Product" label) instead of outline badges.
- Assistant reply: unboxed prose (16px, 1.65, 72ch), a small Maven mark aligned to the first line on `md` and up. The action row (copy, like, dislike, time) shows on hover and is always visible on touch.
- `user-inquiry-response`, `related-message`, `extended-message`, `error-message`: restyled as tiles or chip rows to match.
- Motion: the existing `useEnter` stays; tile grids stagger at 40ms (8 items at most); everything is skipped under reduced motion.

## Phase 4: tool views as bento

- `tool-call-card`: a slimmer tile with icon, name, status (icon and text), duration and the input disclosure.
- Product search: a bento grid in which the top match is a feature tile (2 by 2 on `lg`) and the other results are standard tiles. Product images keep the white well.
- Comparison: a summary tile and per-attribute tiles. The comparison table scrolls inside its own container.
- Details and insight: a hero tile (image, price, rating, store) next to spec, pros and cons and verdict tiles.
- Recommendation, query enhancement and validation, user inquiry: tile layouts with clear primary actions.
- `serper-api-result`: tiles, with its hard-coded colors replaced by tokens.
- Each view's skeleton is updated in the same commit.

## Phase 5: sidebar

- Brand row, a prominent "New chat" action and search, history grouped by date (kept), active chat as a filled pill, the account menu with Appearance pinned at the bottom.
- Rail and mobile sheet behavior unchanged.

## Phase 6: history and settings

- `/history`: a bento grid of chat tiles (title, last message, date, source); empty and loading states mirror it.
- `/chat/settings`: each section (account, models, connections, preferences, usage) becomes a tile in a 42rem form column; usage may span the full width. `ai-settings-skeleton.tsx` follows.

## Phase 7: share, auth, legal

- `/share`: same message and tool-view styling as the chat, rendered static, with the minimal header and shared footer.
- Auth (`auth-shell.tsx` and the four forms): a form tile centered on mobile; on `lg` a two-column layout with a small bento of product capabilities next to the form.
- Legal pages: a readable 72ch column with the minimal header.

## Phase 8: verification loop

- The `impeccable` design skill (critique and audit) runs on each redesigned surface to catch generic or weak layouts and UX regressions.
- Viewports: 320, 375, 414, 768, 1024, 1280, 1440, 1920, in light and dark and in at least one alternate theme set; no horizontal scroll at 320px.
- `bun scripts/check-theme-contrast.ts` after any token change; the axe and responsive e2e specs are updated for the new layouts.
- This loop needs the dev server and the browser, which CLAUDE.md currently forbids. It runs only if the user allows it for this task.

## Commits

One commit to `main` per phase (Phase 0 and Phase 1 separately), conventional commit style, no co-author trailer.
