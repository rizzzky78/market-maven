# Chat modernization implementation plan

Scope: chat UI/layout redesign, global theme sets, GSAP stream animations, a Vitest + Playwright test harness with mocked LLM streams, and bring-your-own LLM expansion.

Decisions taken (from open questions):

1. DESIGN.md is created first and becomes the single design regulation for every later phase.
2. BYO LLM expansion: composer model picker, test connection + custom headers, encryption key rotation.
3. LLM and external APIs are faked with MSW at the HTTP layer, started from Next `instrumentation.ts` only when `MAVEN_E2E=1`.
4. Theme choice persists in the browser only (no DB change for themes).

## Current state (curated from codebase)

Shell and routing

- `src/app/chat/layout.tsx` loads chats server-side, wraps `AppStateProvider` + `AppShell` (`src/components/maven/app-shell.tsx`, shadcn `SidebarProvider`, sidebar width 17rem, cookie `sidebar:state`).
- `src/components/maven/maven-sidebar.tsx` (432 lines) already groups chats by Today / Yesterday / Previous 7 / Previous 30 days and holds a light/dark toggle.
- `src/app/chat/page.tsx`, `c/page.tsx` (query redirect), `c/[id]/page.tsx` all mount `MavenChatProvider` + `Chat` (`src/components/maven/main-chat.tsx`).
- `main-chat.tsx` scrolls the window (`window.scrollTo`) on every message count change; column is `max-w-3xl lg:max-w-7xl`; composer is `sticky bottom-0` with a gradient.
- `src/components/maven/chat-panel.tsx` (459 lines): textarea autogrow (max 240px), Search / Related toggles, source `Select`, rate limit pre-check, quick actions, stage label via `describeStage`.
- No `loading.tsx` for chat routes; only `chat/settings/loading.tsx` + `ai-settings-skeleton.tsx`.

Stream rendering

- Server: `src/app/api/chat/route.ts` -> `orchestrate()` (`src/app/server/orchestrator.ts`) -> `renderTools()` / `createStreamable()` (`src/app/server/stream-ui.ts`, 50 ms throttle, every write carries the whole value).
- Parts: `data-stream` (streamed values), `data-tool` (name, input, status, durationMs), `data-view` (component nodes), transient `data-generation` (stage).
- Client: `LiveMessages` / `AssistantView` in `src/components/custom/view-renderer.tsx` resolve `$stream` refs and render from `viewRegistry`; history renders through `mapUIState` (`src/components/custom/ui-mapper.tsx`).
- `StreamAssistantMessage` re-renders the full `Markdown` (react-markdown + remark-gfm + rehype-raw) on every throttled chunk.
- `ToolCallCard` (`src/components/maven/tool-call-card.tsx`) is static: icon, status, duration, `<details>` input.
- `gsap@3.15` and `@gsap/react@2.1` are installed; `motion@14` is also installed and used (`AnimatePresence` in chat-panel). All GSAP plugins (SplitText, Flip, ScrambleText, CustomEase) ship in the public `gsap` package.

Theming

- `next-themes` with `attribute="class"`, `defaultTheme="light"`, `enableSystem` (`src/app/layout.tsx`).
- Tokens: shadcn HSL triplets in `src/app/globals.css` (`:root` and `.dark`), brand violet `262 83% 58%`, mapped in `tailwind.config.ts` (`darkMode: "class"`).
- Theme toggles exist in three places: `maven-sidebar.tsx`, `footer.tsx` (system/light/dark), `toggle-theme.tsx` (decorative CSS switch, used by `shared-content-footer.tsx`).
- 47 files use hard-coded colors (`bg-white`, `text-black`, `zinc-*`, `[#hex]`); worst: `serper-api-result.tsx` (33), `workflow.tsx` (31), `footer.tsx` (15), `rating-form.tsx` (10). Chat toast in `chat-provider.tsx` uses `bg-[#1A1A1D]`.

BYO LLM (already implemented)

- `AiConnection` (encrypted `apiKeyCipher`, `apiKeyHint`, `baseURL`, `structuredOutputs`), `AiModelAssignment` (per pipeline role), `AiPreferences`, `AiUsage` in `prisma/schema.prisma`.
- AES-256-GCM with HKDF-derived key from `MAVEN_ENCRYPTION_KEY`, AAD bound to `userId:connectionId`, format `v1.<iv>.<tag>.<ct>` (`src/lib/service/ai-settings/crypto.ts`).
- 20 presets incl. custom OpenAI-compatible and Anthropic-compatible endpoints, SSRF guard `isAllowedBaseURL` (`src/lib/agents/providers.ts`).
- Model listing `listProviderModels` (`src/lib/agents/provider-models.ts`), server actions in `src/lib/service/ai-settings/actions.ts`, registry `createModelRegistry` (`src/lib/agents/models.ts`).
- Default models: Gemini with the server key.

Testing

- No test runner, config, or test files. No seed script (CLAUDE.md asks to re-seed after reset). 21 `data-testid` attributes already exist.
- `ai/test` (MockLanguageModelV3, simulateReadableStream) ships with the installed `ai` package.
- External calls to fake: Gemini (default models), Serper, Firecrawl, Tavily, Upstash Redis (REST over fetch), Cloudinary (blur route), Cloudflare Turnstile (auth forms).

## Phase 0: DESIGN.md (design regulation)

File: `DESIGN.md` at repo root (path CLAUDE.md references).

Contents, following established design-system practice (W3C design tokens naming, WCAG 2.2 AA, Material/Apple HIG motion guidance):

1. Principles: content-first, edgeless layout (no boxed containers around the conversation), one accent per theme, density tuned for reading.
2. Token architecture: primitive -> semantic -> component. Semantic names stay the current shadcn set (`background`, `foreground`, `card`, `muted`, `brand`, `border`, `ring`, `sidebar-*`) plus new `surface-raised`, `surface-sunken`, `composer`, `bubble-user`, `code-bg`, `success`, `warning`.
3. Color rules: every theme passes WCAG 2.2 AA (4.5:1 body text, 3:1 UI and large text, 3:1 focus ring); no gradients on surfaces; brand used for focus, active and primary action only.
4. Typography: Satoshi for UI, Geist Mono for code; type scale (12 / 13 / 14 / 15 / 16 / 18 / 24 / 32), assistant prose at 15-16px with 1.65 line-height, max measure 72ch.
5. Spacing and radius: 4px grid; radius scale (composer 24px, cards 12px, chips full).
6. Layout: conversation column 48rem (768px); rich tool views break out to 64rem; breakpoints sm 640 / md 768 / lg 1024 / xl 1280; `dvh` units and `env(safe-area-inset-*)`.
7. Motion: durations (fast 120ms, base 200ms, slow 320ms), eases (CustomEase `maven.out`, `maven.inOut`), transform/opacity only, `prefers-reduced-motion` disables non-essential motion, no motion on restored history.
8. Theme catalog (Phase 2 list) with contrast table.
9. Component rules: composer, message, tool call card, model picker, skeletons, toasts, Driver.js popovers.
10. Do / do not list (no emojis, no glassmorphism blobs, no purple gradient hero, no decorative icons without meaning).

Commit: `docs(design): add DESIGN.md design regulation`.

## Phase 1: Chat layout redesign (modern ChatGPT-style)

Target layout

- Shell: keep `AppShell` + shadcn sidebar. `SidebarInset` becomes `h-dvh` flex column; the conversation scrolls inside its own container (not the window), so the composer stays pinned and the mobile keyboard does not push the header away.
- Header (`app-header.tsx`): 48-56px, transparent until scrolled (hairline border appears on scroll), title truncated, share action, sidebar trigger. No separator line clutter.
- Empty state (`main-chat.tsx`): vertically centered greeting + composer + quick action chips. On first submit, composer moves from center to bottom with GSAP Flip (Phase 3).
- Message column: `max-w-3xl` centered, assistant replies are unboxed prose; user messages are right-aligned `bubble-user` bubbles (max 80%). Rich tool views (`ProductSearch`, `ProductComparison`, `ProductDetailsInsight`, recommendation cards) get a `data-wide` breakout to 64rem on lg+.
- Assistant action row: copy (exists), plus hover-revealed timestamp; always visible on touch.
- Composer (`chat-panel.tsx`): single rounded surface; textarea row; bottom toolbar with Search / Related as compact toggle pills, source select, model picker (Phase 5), send/stop round button. Footnote line "Maven can make mistakes" in muted 12px. Attach badges sit above the textarea inside the surface.
- Scroll: replace `window.scrollTo` with a `useStickToBottom` hook (ResizeObserver + scroll position) that follows the stream only while the user is at the bottom; a floating "scroll to latest" button appears otherwise.
- Sidebar: keep grouping; restyle rows (one line, hover actions), top "New chat" + collapsed icon rail on desktop; theme controls move into the user menu (Phase 2).

Responsive targets: 320, 375, 414 (phones), 768, 1024 (tablets), 1280, 1440, 1920+. Composer respects `env(safe-area-inset-bottom)`; tap targets at least 44px on touch.

Skeletons: add `src/app/chat/c/[id]/loading.tsx` (header + 3 message skeletons + composer); re-check `product-card-skeleton`, `product-comparison-skeleton`, `recommendation-skeleton`, `insight-product-card-skeleton`, `query-*-skeleton`, `user-inquiry-skeleton` against new widths and tokens.

Also touched: `share/page.tsx` + `shared-content.tsx` (reuse the same message components), `chat-provider.tsx` toast class (tokens instead of hex).

Commits: `feat(chat-ui): ...` per contextual step (shell/scroll, empty state, composer, messages, skeletons).

## Phase 2: Theme system (2 schemes x 5 theme sets, global)

Mechanism (browser only)

- Scheme: keep `next-themes` (`light` / `dark` / `system`) with `attribute="class"`, unchanged `.dark` variant.
- Theme set: two independent choices persisted in `localStorage` (`maven:palette:light`, `maven:palette:dark`), applied as `data-palette-light` / `data-palette-dark` on `<html>` by a tiny inline script in `src/app/layout.tsx` `<head>` before paint (no flash), and by a `usePalette` hook on change.
- CSS: `globals.css` keeps the default set in `:root` / `.dark`, overrides per set via `:root[data-palette-light="sage"]:not(.dark)` and `.dark[data-palette-dark="midnight"]`. Each set overrides only semantic tokens.

Theme sets (names final in DESIGN.md, all AA verified)

- Light: Paper (neutral default), Linen (warm sand), Sage (soft green), Mist (cool blue-gray), Rosewood (muted rose).
- Dark: Graphite (neutral default), Midnight (deep navy), Forest (green-black), Espresso (warm brown-black), Ink (blue-violet black).

UI

- One `ThemeMenu` component (scheme segmented control + swatch grid for the active scheme, previews other scheme's choice) in the sidebar user menu and in AI settings Preferences. Replaces the toggle in `maven-sidebar.tsx`; `footer.tsx` keeps its system/light/dark control; `toggle-theme.tsx` stays for the shared page footer or is replaced if you prefer (decide at implementation).
- Hard-coded color audit: replace hex/zinc/white/black utilities with tokens in chat-path components first (`serper-api-result.tsx`, `workflow.tsx`, `code-block.tsx`, `chat-provider.tsx`, sidebar), then landing/blog/tos files so the theme applies globally.
- `code-block.tsx` syntax theme maps to light/dark scheme.

Commits: `feat(theme): ...` (token sets + no-flash script, theme menu, hard-coded color sweep).

## Phase 3: GSAP stream animations

Setup

- `src/lib/motion/gsap.ts`: registers `useGSAP`, `SplitText`, `Flip`, `ScrambleTextPlugin`, `CustomEase` once (client only), defines `maven.out` / `maven.inOut` eases and a `gsap.matchMedia()` gate for `prefers-reduced-motion`.
- Rule: only live messages animate (`LiveMessages`); history from `mapUIState` and shared chats render static.

Animations

1. User message enter: bubble `y: 8 -> 0`, `opacity`, 200ms.
2. Assistant streaming text: no per-chunk React-driven tweening. A `MutationObserver` on the markdown container animates only newly appended block nodes (paragraph, list item, table row, code block) with `opacity` + `y: 4`, batched per frame; a lightweight blinking caret (CSS) sits at the stream tail; caret removed on `done`.
3. Markdown cost: memoize completed blocks (split text at block boundaries, render finished blocks once, re-render only the tail block) so react-markdown work per chunk stays O(tail).
4. Thinking / stage label: replaces static label with a 3-dot timeline + ScrambleText transition when `data-generation` stage changes (`describeStage`).
5. Tool call card: enter (scale 0.98 -> 1, opacity), running shimmer (CSS gradient on transform), status change running -> done uses Flip to collapse the detail area and a short icon crossfade; input disclosure height animates with GSAP.
6. Tool views (product cards, comparison rows, recommendations): stagger enter (40ms) the first time a node list grows; never re-animate on value updates.
7. Empty -> active transition: Flip of the composer from center to bottom on first submit; greeting SplitText fade-out.
8. Scroll-to-latest button and stop/send button morph.

Performance guardrails

- transform/opacity only, `will-change` set during tween and cleared after, `gsap.context` per message via `useGSAP` scope, cleanup on unmount, `overwrite: "auto"`.
- `motion` stays only where already used; no new `motion` usage in chat (one animation engine on the stream path).
- Verified in Phase 4 E2E with a long streamed reply fixture (no layout shift assertions, reduced-motion project).

Commits: `feat(chat-motion): ...` per animation group.

## Phase 4: Test harness (Vitest + Playwright, one command)

Dependencies (dev, via `bun add -d`)

- `vitest`, `@vitest/coverage-v8`, `@playwright/test`, `msw`, `@axe-core/playwright`, `vite-tsconfig-paths`.

Layout

- `vitest.config.ts`: two projects. `unit` (node env: crypto, providers `isAllowedBaseURL`, ai-settings schema, `preferencesInstruction`, `describeStage`, `mutate-messages`, rate-limit math, palette script). `integration` (node env: `createStreamable` / `renderTools` with a recording writer, `orchestrate()` with `MockLanguageModelV3` from `ai/test`, `POST /api/chat` handler with MSW + test DB, ai-settings actions against test DB).
- `playwright.config.ts`: `webServer` runs `next build && next start` with `.env.test` and `MAVEN_E2E=1`; projects: desktop Chromium, mobile (Pixel 7), tablet (iPad), reduced-motion, dark scheme. Global setup creates `storageState` for the seeded user.
- `tests/unit/**`, `tests/integration/**`, `tests/e2e/**`, `tests/mocks/**` (MSW handlers + fixtures shared by Vitest and the Next server).

LLM and API mocks (MSW, HTTP layer)

- `src/instrumentation.ts`: `register()` dynamically imports `tests/mocks/server` only when `NEXT_RUNTIME === "nodejs"` and `MAVEN_E2E === "1"`; `onUnhandledRequest: "error"` for external hosts, bypass for localhost and DB.
- Gemini handler: `:streamGenerateContent?alt=sse` emits realistic SSE chunks (word-group splits, jittered 15-60ms delays via ReadableStream) for text, `functionCall` parts for tool routing, JSON parts for structured extraction.
- Fixture router: picks a fixture by the request's system instruction (matched against the prompt constants exported from `src/lib/agents/constant/md`) and by a scenario keyword in the user message (for example "e2e-search", "e2e-compare", "e2e-error", "e2e-slow").
- OpenAI-compatible handler on `https://mock-llm.test/v1` (`/models`, `/chat/completions` SSE) and Anthropic-compatible handler, used by BYO connection E2E (public host, passes the SSRF guard, never leaves the process).
- Serper, Firecrawl, Tavily, Upstash REST (in-memory KV), Cloudinary handlers with fixtures. Turnstile uses Cloudflare's published always-pass test keys in `.env.test`.

Test database and seed

- `.env.test` (gitignored) + `.env.test.example`: separate `DATABASE_URL` (test DB), test `BETTER_AUTH_SECRET`, test `MAVEN_ENCRYPTION_KEY`.
- `prisma/seed.ts` (registered in `prisma.config.ts`): test user(s) via the Better Auth server API, sample chats per tool type, one BYO connection. Also usable for the dev DB re-seed rule in CLAUDE.md.

E2E coverage by module (tagged for filtering)

- `@auth`: login, register (email verification mocked via Resend handler), logout, protected route redirect.
- `@chat`: new chat, URL replace to `/chat/c/:id`, streamed text renders incrementally, stop mid-stream, error reply, history reload, scroll-follow behavior.
- `@tools`: searchProduct, getProductDetails, productsComparison, recommendator, webResearch, inquireUser (card status running -> done, view renders, durations).
- `@ai-settings`: add/edit/delete connection, test connection, custom headers, model assignment, preferences, usage.
- `@model-picker`: switch model in composer, request uses chosen connection (asserted at the mock).
- `@theme`: every scheme x theme set renders, persists across reload, no flash (attribute present before hydration), axe AA contrast on chat page.
- `@share`, `@history`, `@responsive` (layout snapshots per viewport project).

Single command and report

- `package.json` scripts: `test` -> `bun scripts/test/run.ts`; `test:unit`, `test:integration`, `test:e2e`; module filter `bun run test -- --module chat` maps to Vitest project/name filter and Playwright `--grep @chat`.
- `scripts/test/run.ts`: reset test DB (`prisma migrate reset --force --skip-seed` on test URL) -> seed -> Vitest (json + junit reporters) -> Playwright (json + html reporters, trace/screenshot/video on failure) -> merge.
- Output `test-results/summary.md` + `test-results/summary.json`: totals per module, each failure with test title, module tag, first error line, `file:line`, trace/screenshot paths, and the exact rerun command. Built for the fix loop: read summary, fix, rerun only failing modules.
- `.gitignore`: `test-results/`, `playwright-report/`, `.env.test`.

Commits: `test(harness): ...` (config + mocks + seed, unit, integration, e2e per module, runner + report).

## Phase 5: BYO LLM expansion

5a. Composer model picker

- Picker in the composer toolbar: "Maven default" + each user connection -> its models (cached `fetchConnectionModels` result via SWR, fallback to the connection's assigned models, free-text model id).
- Selection persists per browser (zustand `persist`, already a dependency), shown as a compact pill with provider label.
- Request: `ChatRequestBody` gains optional `modelOverride: { connectionId, model }`. `route.ts` validates the connection belongs to the user (from `loadAgentSettings`), then `createModelRegistry` applies it to the `default` role for this request only. Invalid override returns 400 with a readable message.
- Empty state when the user has no connections: picker links to AI settings.

5b. Test connection + custom headers

- Server action `testConnection` (saved connection or unsaved form input): runs `listProviderModels`; if the endpoint has no `/models`, sends a 1-token `generateText` to the chosen model. Returns ok, latency, model count or the provider error (key never echoed). Rate limited per user.
- `AiConnection.headersCipher String?`: encrypted JSON of up to 10 headers; names validated (`^[A-Za-z0-9-]{1,64}$`), denylist (`host`, `content-length`, `connection`, `transfer-encoding`, `cookie`, `te`, `upgrade`, `proxy-*`). View returns header names + value hints only. Passed to `createOpenAICompatible` / `createAnthropic` / OpenAI providers and to `listProviderModels`.
- `connection-dialog.tsx`: headers editor (key/value rows), "Test connection" button with inline result.
- Migration: edit `prisma/migrations/0_init` to keep one migration, then `prisma migrate reset` + seed.

5c. Encryption key rotation

- New format `v2.<kid>.<iv>.<tag>.<ct>`, `kid` = first 8 hex chars of SHA-256 of the derived key. `v1` still decrypts with the current key.
- Env: `MAVEN_ENCRYPTION_KEY` (current), `MAVEN_ENCRYPTION_KEY_PREVIOUS` (optional, comma separated). Decrypt selects key by `kid`; encrypt always uses current.
- CLI `bun run keys:rotate` (`scripts/rotate-encryption-key.ts`): re-encrypts every `apiKeyCipher` and `headersCipher` with the current key in batches, `--dry-run`, prints counts, never prints secrets.
- `.env.example` documents the rotation procedure.

Commits: `feat(ai-settings): ...` per 5a / 5b / 5c.

## Order and dependencies

1. Phase 0 DESIGN.md (blocks 1, 2, 3).
2. Phase 2 theme tokens before Phase 1 restyle, so components are built on final tokens.
3. Phase 1 layout.
4. Phase 3 motion (needs Phase 1 structure).
5. Phase 5 BYO expansion (picker needs Phase 1 composer).
6. Phase 4 harness can start in parallel with 1 but its E2E specs land last, against final DOM and `data-testid`s.

Work stays single-threaded per CLAUDE.md; each phase commits and pushes to `main` per contextual step.

## Risks and open items

- `next build` per E2E run is slow (minutes); `test:e2e --dev` variant against `next dev` for faster loops is optional.
- Gemini SSE format and structured-output fixtures must track `@ai-sdk/google` versions; fixture router fails loudly on an unknown system prompt.
- Splitting markdown into memoized blocks must not break tables or code fences mid-stream (tail block owns any open fence).
- Hard-coded color sweep across 47 files touches landing/blog pages; visual review needed there.
- Rate limit pre-check (`checkRateLimit`) runs against Upstash; tests rely on the in-memory KV mock.
