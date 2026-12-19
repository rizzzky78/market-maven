# Market Maven design regulation

This file is the single source of design rules for Market Maven. Every UI change (chat, sidebar, history, settings, auth, legal and shared pages, Driver.js tours, skeletons) follows it. The app has no marketing site: `/` redirects to `/chat`. When a rule here and a component disagree, the component is wrong.

## 1. Principles

1. Content first. The conversation and product data are the interface; chrome stays quiet.
2. Edgeless shell, tiled blocks. The shell and the conversation are never boxed; regions are separated by space, type and at most a hairline border, and layouts fill the current viewport instead of a fixed-width card. Grouped content inside them (suggestions, tool views, history entries, settings sections) is shown as bento tiles (see section 6).
3. One accent per theme. `brand` is the only saturated color on a screen besides status colors.
4. Density tuned for reading. Prose is comfortable (15 to 16px, 1.65 line height, 72ch measure); controls are compact but never under the touch target minimum.
5. Accessible by default. WCAG 2.2 AA is a release requirement, not a polish pass.

## 2. Token architecture

Three layers. Components only ever use the semantic layer.

1. Primitive: raw HSL triplets per theme set in `src/app/globals.css` (`--background`, `--brand`, and so on inside each set block). Format is `H S% L%` without `hsl()`, consumed as `hsl(var(--token))` so Tailwind opacity modifiers work (`bg-brand/10`).
2. Semantic: the Tailwind color names in `tailwind.config.ts`. Some are primitives directly; the rest are aliases derived once in the alias block of `globals.css`.
3. Component: a component may compose semantic tokens (`bg-composer`, `bg-bubble-user`), never introduce raw colors.

### Semantic tokens

| Token | Utility | Use |
| --- | --- | --- |
| `background` / `foreground` | `bg-background`, `text-foreground` | Page surface and body text |
| `card` / `card-foreground` | `bg-card` | Grouped content that must read as one unit (product card, tool view) |
| `surface-raised` | `bg-surface-raised` | Menus, popovers, dialogs, floating controls |
| `surface-sunken` | `bg-surface-sunken` | Sidebar, wells, inset regions |
| `composer` | `bg-composer` | Chat input surface |
| `bubble-user` | `bg-bubble-user` | User message bubble |
| `code-bg` | `bg-code-bg` | Inline code and code blocks |
| `muted` / `muted-foreground` | `bg-muted`, `text-muted-foreground` | Secondary fills, secondary text, placeholders |
| `secondary`, `accent` | `bg-secondary`, `bg-accent` | Hover and selected fills (aliases of `muted`) |
| `primary` / `primary-foreground` | `bg-primary` | Neutral high-emphasis button (alias of `foreground` on `background`) |
| `brand` / `brand-foreground` | `bg-brand`, `text-brand` | Primary action, active state, focus, links |
| `border` | `border-border` (default) | Decorative hairlines between regions |
| `input` | `border-input` | Form control boundaries (3:1 against background) |
| `ring` | `ring-ring` | Focus indicator (alias of `brand`) |
| `destructive`, `success`, `warning` (+ `-foreground`) | `text-destructive`, `bg-success` | Status. Text use and filled use both pass AA |
| `popover`, `sidebar-*` | shadcn names | Aliases kept for shadcn primitives |

Rules:

- Never use hex, `rgb()`, `bg-white`, `text-black`, or palette scales (`zinc-*`, `gray-*`, `neutral-*`, `slate-*`, `red-400`) in components.
- Fixed colors are allowed only where the content does not change with the theme, each marked with a short TS doc comment:
  - `text-white` / `bg-black/*` scrims on top of photos or video, and modal overlays (`bg-black/80`).
  - Product image wells (`bg-white`), because product photos ship on white.
  - The Maven logo artwork and third-party brand marks (Google, LinkedIn, Discord, marketplace badges such as Shopee).
  - Transactional email HTML (`src/lib/auth/email.ts`), where CSS variables are not supported.
- Third-party surfaces (syntax highlighting, maps, embeds) pick their light or dark variant from `resolvedTheme`.
- Adding a token means adding it to every theme set (or to the alias block), to `tailwind.config.ts`, to this table, and to the pairs in `scripts/check-theme-contrast.ts` when it carries text.

## 3. Color and accessibility (WCAG 2.2 AA)

- Body text and any text under 24px (or 18.66px bold): at least 4.5:1 against its surface.
- Large text, icons that carry meaning, and UI component boundaries (`input`): at least 3:1.
- Focus indicator: 2px `ring` with 2px offset, at least 3:1 against the adjacent surface. Never remove an outline without a visible replacement (`focus-visible:ring-2 focus-visible:ring-ring`).
- Color is never the only signal: pair status colors with an icon or text.
- No gradients on surfaces. Brand is used for focus, active and primary action only, not for decoration.
- Touch targets at least 44 by 44px on touch devices; 24 by 24px minimum (WCAG 2.5.8) on pointer devices.
- `prefers-reduced-motion` and `prefers-contrast` are respected (see motion rules).

Verify after any token edit:

```
bun scripts/check-theme-contrast.ts
```

The script exits non-zero when a pair fails. `--table` prints the table in section 8.

## 4. Typography

- UI and prose: Satoshi (`font-(family-name:--font-satoshi)`). Code: Geist Mono (`font-mono`, `--font-geist-mono`). No display faces.
- Scale (px): 12, 13, 14, 15, 16, 18, 24, 32, 40. Map to Tailwind `text-xs` (12), `text-[13px]`, `text-sm` (14), `text-[15px]`, `text-base` (16), `text-lg` (18), `text-2xl` (24), `text-[32px]`, `text-[40px]`.
- Assistant prose: 15px on mobile, 16px from `md`, line height 1.65, max measure 72ch.
- UI labels 13 to 14px, medium weight. Captions and footnotes 12px `text-muted-foreground`.
- Headings use weight and size, never color, for hierarchy. `tracking-tight` on 18px and above.
- Numbers in tables and prices use `tabular-nums`.

## 5. Spacing and radius

- 4px grid. Use Tailwind spacing steps (1 = 4px); avoid arbitrary values off the grid.
- Vertical rhythm inside the conversation: 24px between messages, 12px between blocks inside a message.
- Radius: `--radius` is 12px. Cards and tool views `rounded-lg` (12px), inputs and buttons `rounded-md` (10px), composer 24px (`rounded-3xl`), chips, pills and avatars `rounded-full`, menus `rounded-xl`.
- Elevation is expressed by surface tokens first, then `shadow-sm` for floating elements. No heavy drop shadows, no glass blur.

## 6. Layout

- Shell: sidebar (17rem expanded, icon rail collapsed, sheet on mobile) plus an inset that fills `h-dvh`. The conversation scrolls in its own container so the composer stays pinned.
- Conversation column: `max-w-3xl` (48rem) centered with `px-4` (mobile) to `px-6`.
- Rich tool views (product search, comparison, insight, recommendations) may break out to 64rem on `lg` and up (`data-wide`).
- Settings and documents: content left-aligned in a column up to 42rem for forms, full width for tables.
- Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Test at 320, 375, 414, 768, 1024, 1280, 1440 and 1920.
- Use `dvh` units, never `vh`, for full-height regions. Pinned bottom UI pads with `env(safe-area-inset-bottom)`.
- No horizontal page scroll at 320px. Tables scroll inside their own container.

### Chat panel language

Everything under `/chat` (shell, sidebar, conversation, composer, tool views, settings) follows this language. It borrows the structure of the Astryx design system (astryx.atmeta.com: the AI Chat, AI Chat Landing, Settings and Shell templates) and keeps Maven's own color tokens and theme sets; never copy Astryx colors, logo or brand.

- Fill, not line. Containers are separated by tonal fills (`bg-muted/60`, `bg-surface-sunken`, `bg-foreground/5`), not hairline borders. Hairlines stay only where a control needs a 3:1 boundary (`border-input`) or between long list sections.
- Layers. Floating and focused surfaces (composer input, menus, popovers) are `bg-surface-raised` or `bg-composer` with `shadow-sm` over a tonal base. Depth comes from one fill step plus a soft shadow, never from heavy shadows or blur.
- Shape. Composer `rounded-3xl`; cards and result rows `rounded-2xl`; user bubble `rounded-[20px]`; nav items and segmented options `rounded-lg`; buttons, chips and avatars `rounded-full`; tokens (inline mono chips) `rounded-md`.
- Buttons. Primary neutral: `bg-primary text-primary-foreground`, pill. Secondary: `bg-foreground/10`, pill. Ghost: transparent, `hover:bg-foreground/5`. Brand fill only for send and the single primary action of a view.
- Type. Satoshi stays. The empty-state question is large and regular weight (`text-[32px] md:text-[40px] font-normal tracking-tight`); labels 13 to 14px medium; metadata 12px `text-muted-foreground`. Tokens use `font-mono text-xs bg-muted px-1.5 rounded-md`.
- Header 48px (56px from `md`): sidebar trigger, chat title (truncated), icon actions on the right. No hairline; the conversation scrolls under a background fade-free edge.
- Empty chat: a small eyebrow (sparkle icon plus "Hi, <first name>"), the question, the composer, then one row of ghost suggestion buttons (icon plus label) that wraps. No suggestion tiles.
- Composer: a stacked surface. Attachments (attached product, compared products) sit on a tonal tray (`bg-muted`) behind the top edge of the input card; the input card is `bg-composer rounded-3xl shadow-sm`. Toolbar: ghost dropdown buttons with icon, label and chevron (tools, source, model) on the left, round send on the right.
- Messages: assistant replies start with a `size-8` round Maven avatar in a left gutter, prose unboxed beside it, then a metadata row (time, model, status). Tool activity shows inline as compact lines (spinner or status icon, verb, token chips, duration) and collapses into an "N steps" disclosure once settled. User messages are right-aligned `bg-bubble-user rounded-[20px] px-4 py-2.5` with a metadata line below (time).
- Results: navigable results are clickable cards (thumbnail or icon, title, subtitle, chevron) on a tonal fill. Product grids use the same card with the white image well.
- Sidebar: `bg-surface-sunken`, nav items `rounded-lg`, active item `bg-foreground/10 font-semibold`, "New chat" as a primary neutral pill.
- Settings: a left section nav (vertical on `lg`, horizontal scroll row below) and content sections as tonal cards with form rows (label and help text left, control right on `md` and up).

### Bento tiles

Bento tiles apply to pages outside `/chat` (history, share, auth, rate). Inside `/chat` the chat panel language above replaces them.

- Tile: `bg-card` with hairline `border`, no shadow at rest. Radius `rounded-xl`. Padding `p-4`, `p-5` from `md`.
- Grid: `grid gap-4`. Columns: 1 at base, 2 from `sm`, 3 or 4 from `lg`. A grid has at most one feature tile, which spans 2 columns and, on `lg`, 2 rows.
- Inside a tile: label row (icon plus 13px medium label, optional status or meta pushed right), then content, then an optional action row. Numbers `tabular-nums`.
- Interactive tile: the whole tile is the link or button, `hover:bg-accent/50`, `focus-visible:ring-2 focus-visible:ring-ring`, at least 44px tall, `transition-colors duration-100`.
- Tiles nest one level at most; a tile inside a tile uses `bg-muted` without a border.
- Assistant prose, the user bubble and the composer are not tiles.

## 7. Motion

- Durations: fast 120ms (hover, press), base 200ms (enter, state change), slow 320ms (layout moves, Flip).
- Eases: GSAP CustomEase `maven.out` (enter, settle) and `maven.inOut` (move), defined once in `src/lib/motion/gsap.ts`. CSS fallbacks: `cubic-bezier(0.2, 0, 0, 1)` and `cubic-bezier(0.4, 0, 0.2, 1)`.
- Animate `transform` and `opacity` only. Set `will-change` for the tween and clear it afterwards. One exception: the tool call card input disclosure tweens its `height` (small, user-triggered, skipped under reduced motion).
- Only live content animates. Restored history, shared chats and server-rendered pages render static.
- Stagger lists at 40ms per item, capped at 8 items.
- `prefers-reduced-motion: reduce` removes all non-essential motion (enter, stagger, Flip); state changes become instant cross-fades of 120ms or less.
- GSAP is the engine on the chat stream path. `motion` stays only where it is already used.

## 8. Theme catalog

Scheme (light, dark, system) comes from `next-themes` with `attribute="class"`. Each scheme has five theme sets, chosen independently and stored in this browser:

- `localStorage` keys `maven:palette:light` and `maven:palette:dark`.
- Applied as `data-palette-light` / `data-palette-dark` on `<html>` by `PALETTE_INIT_SCRIPT` (`src/lib/theme/palette.ts`) inline in the head of `src/app/layout.tsx`, before first paint, so there is no flash.
- Changed through `setPalette` / `usePalette` (`src/lib/theme/use-palette.ts`); other tabs follow through the `storage` event.
- The first set of each scheme is the default and lives in the scheme base block (`:root, .light` and `.dark`). Other sets override primitives with `[data-palette-light="id"]:not(.dark)` and `.dark[data-palette-dark="id"]`. Selectors are not bound to `:root` so a swatch element carrying the class and attribute previews that set with its real tokens.

| Scheme | Set | Character | Brand |
| --- | --- | --- | --- |
| Light | Paper (default) | Neutral white | Violet `262 83% 58%` |
| Light | Linen | Warm sand | Terracotta `18 72% 40%` |
| Light | Sage | Soft green | Green `152 58% 28%` |
| Light | Mist | Cool blue-gray | Blue `212 80% 40%` |
| Light | Rosewood | Muted rose | Rose `345 62% 38%` |
| Dark | Graphite (default) | Neutral near-black | Violet `263 70% 70%` |
| Dark | Midnight | Deep navy | Sky `213 94% 68%` |
| Dark | Forest | Green-black | Green `145 55% 55%` |
| Dark | Espresso | Warm brown-black | Amber `30 85% 62%` |
| Dark | Ink | Blue-violet black | Lavender `258 90% 76%` |

Status colors (`destructive`, `success`, `warning`) are shared per scheme and verified against every set.

### Contrast table

Ratios from `bun scripts/check-theme-contrast.ts --table`. Regenerate this table when a value changes.

| Pair | Min | paper | graphite | linen | sage | mist | rosewood | midnight | forest | espresso | ink |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Body text | 4.5 | 19.8 | 19.0 | 16.4 | 16.5 | 16.6 | 16.2 | 17.5 | 16.6 | 16.2 | 16.7 |
| Text on card | 4.5 | 19.0 | 18.0 | 15.4 | 15.5 | 15.4 | 15.0 | 16.5 | 15.4 | 15.1 | 15.8 |
| Text on raised | 4.5 | 19.8 | 17.2 | 17.1 | 17.2 | 17.4 | 17.1 | 15.8 | 14.6 | 14.3 | 15.1 |
| Text on sidebar | 4.5 | 19.0 | 18.3 | 15.4 | 15.5 | 15.4 | 15.0 | 17.8 | 17.0 | 16.5 | 17.0 |
| User bubble | 4.5 | 17.3 | 14.9 | 13.8 | 13.9 | 13.7 | 13.5 | 13.7 | 12.3 | 12.1 | 13.1 |
| Code | 4.5 | 18.3 | 17.6 | 14.8 | 14.8 | 14.7 | 14.3 | 16.9 | 15.8 | 15.5 | 16.1 |
| Muted text | 4.5 | 5.7 | 7.8 | 6.2 | 6.5 | 6.5 | 6.7 | 8.2 | 8.3 | 8.1 | 8.2 |
| Muted on card | 4.5 | 5.5 | 7.4 | 5.8 | 6.1 | 6.1 | 6.2 | 7.8 | 7.7 | 7.5 | 7.7 |
| Muted on muted | 4.5 | 5.3 | 6.0 | 5.5 | 5.7 | 5.7 | 5.7 | 6.6 | 6.4 | 6.2 | 6.6 |
| Muted on sidebar | 4.5 | 5.5 | 7.6 | 5.8 | 6.1 | 6.1 | 6.2 | 8.3 | 8.5 | 8.2 | 8.3 |
| Brand button | 4.5 | 5.7 | 5.7 | 5.5 | 6.0 | 6.2 | 7.6 | 7.6 | 9.2 | 8.7 | 7.1 |
| Brand text/link | 4.5 | 5.7 | 6.3 | 5.2 | 5.6 | 5.7 | 7.0 | 7.6 | 9.2 | 8.7 | 7.1 |
| Focus ring on sidebar | 3 | 5.4 | 6.1 | 4.9 | 5.3 | 5.4 | 6.5 | 7.7 | 9.4 | 8.8 | 7.2 |
| Input border | 3 | 3.7 | 3.7 | 3.6 | 3.8 | 3.9 | 4.0 | 3.4 | 3.8 | 3.8 | 3.5 |
| Destructive text | 4.5 | 5.8 | 5.5 | 5.5 | 5.5 | 5.4 | 5.4 | 5.4 | 5.2 | 5.2 | 5.3 |
| Destructive button | 4.5 | 5.8 | 5.5 | 5.8 | 5.8 | 5.8 | 5.8 | 5.5 | 5.5 | 5.5 | 5.5 |
| Success text | 4.5 | 5.8 | 10.1 | 5.4 | 5.4 | 5.4 | 5.3 | 9.8 | 9.6 | 9.6 | 9.7 |
| Warning text | 4.5 | 6.4 | 10.9 | 6.0 | 6.0 | 6.0 | 5.9 | 10.6 | 10.4 | 10.3 | 10.5 |

## 9. Component rules

### Theme menu

- One component, `ThemeMenu` (`src/components/maven/theme-menu.tsx`): mode segmented control (Light, Dark, System) and a swatch row per scheme, the active scheme first.
- Mounted in the sidebar account menu (Appearance submenu), AI settings Preferences and the shared page footer. Do not add other theme toggles.

### Composer

- Single `bg-composer` surface, 24px radius, `border-input` boundary, no gradient fade above it.
- Textarea row, then a toolbar row: toggle pills, source select, model picker, round send or stop button (brand fill).
- Footnote below in 12px `text-muted-foreground`.

### Messages

- Assistant replies are unboxed prose on `background`; no avatar bubble or card around text.
- User messages are right-aligned `bg-bubble-user` bubbles, max 80% width, `rounded-3xl`.
- Action row (copy, timestamp) is revealed on hover and always visible on touch.

### Tool call card

- `bg-card` with hairline `border`, 12px radius, icon plus name plus status plus duration on one line.
- Status uses icon and text, not color alone. Running state may shimmer (transform-based), done and error states are static.

### Model picker

- Compact pill in the composer toolbar showing provider and model; opens a `surface-raised` menu.
- Disabled models show the reason in text.

### Skeletons

- Every async surface has a skeleton that mirrors its final layout and widths, built from `Skeleton` (`bg-muted`, pulse disabled under reduced motion).
- Changing a component means updating its skeleton in the same change.

### Toasts

- Sonner with `surface-raised` and `foreground`; status icon colored by status token. No hard-coded dark toast.

### Driver.js tours

- Popovers are styled with tokens (`surface-raised`, `foreground`, `border`, `brand` buttons) and Satoshi. Never ship the default Driver.js style.
- Steps target the element itself, not its container.

### Code blocks

- `bg-code-bg` with `font-mono`; the syntax theme follows `resolvedTheme` (light theme on light, dark theme on dark).

## 10. Do and do not

Do:

- Use semantic tokens for every color, including borders and rings.
- Check new or changed tokens with the contrast script.
- Keep layouts edgeless and viewport-fitted.
- Give every interactive element a visible focus state and an accessible name.
- Respect reduced motion and touch target sizes.

Do not:

- Use emojis anywhere in the UI or codebase.
- Use glassmorphism, blurred blobs, purple gradient heroes or decorative gradients on surfaces.
- Add decorative icons without meaning; icons accompany labels or carry state.
- Box the conversation in a card or fixed-width container.
- Use `vh` for full-height layouts, or animate layout properties (width, height, top, left), except the documented tool call disclosure.
- Add a second accent color within one theme set.
