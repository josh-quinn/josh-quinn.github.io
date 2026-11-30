# DESIGN.md

The design system for this site. It is the only authority on type, colour, spacing and layout: `src/styles/tokens.css` mirrors the tokens below, stylelint enforces them, and the design critic (`evals/design-critic/`) scores pages against this file. Change this file and `tokens.css` together.

## References

- **Primary: pi.dev**, in its light theme. The model for type, colour, technical-paper texture, islands, motion and density. It sets an old-style serif in slate ink on warm engineering-grid paper, with small mono labels, hairline-bordered panels ("islands"), gentle entrance motion, and nothing loud.
- **Secondary: lefos.com.** Visual reference only (no values are taken from it): italic serif display headings and calm, compact text blocks.

Reference screenshots are captured at runtime into the uncommitted `.cache/reference/` by `scripts/reference-screens.ts` (at most once a day; the cached copy is used, with a note, when the site is unreachable). No third-party screenshot, logo, name or mark is ever committed or shown on the built site.

## Character

Compact, tidy and quiet, on technical paper. Text blocks are neat and justified-feeling, headers are modest, and the page reads like a well-set engineering notebook, not a landing page. The opposite of "big headers, fonts, pictures and boxes".

## Type

- **Body and headings: one old-style serif** with the feel of the Plantin family (robust, slightly condensed, large x-height). This site uses a free (OFL) serif chosen from a side-by-side comparison (see "Fonts"). Body weight is a touch above regular (450).
- **Display headings: the same serif, in italic**, as on lefos.com. `h1` and `h2` are italic; `h3` is upright semibold. Headings stay modest: `h1` is 1.875rem (about 34px), about 1.9 times the body size.
- **UI, labels, metadata and terminal-style boxes: Departure Mono**, falling back to Commit Mono, then the system mono. Labels are 11px, uppercase, tracked at 0.12em.
- **Terminal screens: Commit Mono** (`--font-term`) at `--text-term` (0.8rem), line height 1.5. Departure Mono stays on the terminal's caption bar and strip.
- Root size 18px. **Body 1rem (18px) at every width**: normal paragraph text stays a comfortable reading size, not a display size. Line height 1.55. Paragraphs are justified with hyphenation from 48rem up, and ragged-right on narrow screens (justifying a short line opens rivers). `text-wrap: pretty` on body text, `balance` on headings.

## Colour

Warm paper, slate ink, one restrained accent. Light and dark: every colour token is a `light-dark(light, dark)` pair, so the table below shows the light value and the dark pairs follow it. **Dark is the default**, whatever the OS prefers. The `[ THEME ]` switch (bottom right of every page) changes it to light, and the choice is remembered across pages and reloads (`localStorage`, set on `<html>` as `data-theme` before first paint, ADR 0009). Without script it is a hidden checkbox that switches the theme for the page view (`tokens.css` flips `color-scheme` with `:has()`).

| Token | Value | Use |
|---|---|---|
| `--paper` | `#ebe7e4` | page background |
| `--paper-deep` | `#dacbc2` | deeper paper, rare fills |
| `--paper-raised` | `#f3f2f0` | island surface |
| `--paper-cool` | `#eef1f3` | terminal island body |
| `--ink` | `rgba(37,47,61,.96)` (`#252f3df5`) | body text and headings: slate, never black |
| `--ink-soft` | `#384251dc` | secondary copy |
| `--muted` | `#5c5752` | labels, metadata |
| `--link` / `--accent` | `rgb(75,96,124)` (`#4b607c`) | links and the one accent |
| `--accent-warm` | `#844f3b` | very sparing warm accent; never large areas |
| `--line` / `--line-strong` | `#8b847d59` / `#5c57528c` | hairlines, underlines |
| `--selection`, `--focus-ring` | `#4b607c24`, `#4b607c80` | selection and focus |

Dark pairs: `--paper` `#16191d`, `--paper-deep` `#252a31`, `--paper-raised` `#1e2328`, `--paper-cool` `#191f26`, `--ink` `#ece8e3f2`, `--ink-soft` `#cbc7c2dc`, `--muted` `#a09b94`, `--link` / `--accent` `#9fb6d6`, `--accent-warm` `#d6a088`, `--line` `#a8a29a40`, `--line-strong` `#cbc7c26b`, `--selection` `#9fb6d63d`, `--focus-ring` `#9fb6d6a6`. The grid tokens use the light ink at the same low alphas, and the vignette, fade and top wash use dark paper.

## Paper

The page sits on technical paper: an engineering grid on warm paper, fixed behind the content (`src/styles/paper.css`).

- **`body::before`** draws the grid:
  - a 20px major cell (`--grid-cell`) in `--grid-major` (`#252f3d12`);
  - minor 1px lines every cell/5 (4px) in `--grid-minor` (`#252f3d08`);
  - a small cross mark at each major intersection in `--grid-cross` (`#252f3d1d`).
- **`body::after`** is the vignette. It has three parts:
  - a paper wash from the top (`--paper-top-wash`, `#ebe7e48c`) that makes the grid noticeably lighter across the top half of the screen, reaching full strength by mid-screen;
  - a soft wash at the edges (`--paper-vignette`, `#ebe7e426`);
  - a fade (`--paper-fade`) that lets the grid fade out towards the bottom of the screen.
- Both layers are drawn with CSS gradients. These are *structural* gradients (lines, marks, a fade), and `paper.css` is the only file stylelint allows them in. Decorative colour gradients are on the never list.

Contrast: `--ink`, `--muted` and `--link` all meet WCAG AA for body text on `--paper` (checked by axe on every built page, and on the home page in dark).

## Layout

- One narrow column, `--measure` 34rem (about 70 characters), centred, with `--gutter` side padding (1rem, 2rem from 48rem up).
- Pages with a nav bar or a split use the wide container (`.page-wide`, `--measure-wide` 60rem). Text inside it keeps `--measure` (`.measure`), left-aligned.
- **Split** (`.split`): from 64rem (1024px) up, two columns: a media island on the left (`.split-media`, sticky) and a column of prose sections on the right (`.split-prose`, `--measure` wide, italic section headings at `--text-section`). Below 64rem it stacks into one column, media first.
- Compact vertical rhythm from the spacing scale; sections separated by a hairline and `--space-7`, not by boxes.
- Modest headers: a mono label, then a small italic heading. No hero.
- Lists are plain.

## Islands

Islands are panels that sit on the grid, like the terminal and preview panels on the reference:

- a raised paper surface (`--paper-raised`), a hairline border (`--border`), a 4px radius (`--radius-2`), and **no drop shadow**;
- an optional bar at the top with a mono label, separated by a hairline;
- an optional caption strip at the bottom (`.island-foot`) with a mono label, separated by a hairline;
- a terminal island (`.terminal`) has a cool panel body (`--paper-cool`), mono text and a blinking block cursor.

Use them for small, self-contained things (a terminal snippet, a set of facts), one or two to a page, never as a grid of cards. The home page's story terminals are one island in effect: in story mode they share one cell and only one shows at a time; in the static layout each pane sits beside its own chapter, never in a grid.

## Components

All in `src/styles/components.css`: CSS only, tokens only. The only JavaScript is the home-page terminal and the theme scripts (see "Motion").

- **Announcement bar** (`.announce`, an `aside` first in `body`): a thin full-width strip at the very top, on `--paper-cool` over a hairline, with one short centred italic serif line at `--text-detail`. At most one per page.
- **Mono nav bar** (`header.navbar`): the site's links set directly on the paper, with a hairline underneath. The first link (`.navbar-brand`) is the site name; other links sit in a `ul`. All are Departure Mono, uppercase, at `--text-label`, tracked `--tracking-label`, not underlined, in `--ink-soft` (`--ink` for the brand, on hover and for `aria-current="page"`). It links only to pages that exist in the build.
- **Bracket link** (`a.bracket`): `[ LIKE THIS ]`. Mono, uppercase, tracked, on a faint raised fill (`--paper-raised`) with a hairline border and a 2px radius, no shadow. The brackets are generated content with empty alt text, so they are not part of the link's accessible name. Hover and `aria-current="page"` darken the text and the border.
- **Split with a sticky media island**: see "Layout". The media island usually has a bar on top, a terminal body and a caption strip at the bottom.
- **Typed line** (`.typed`, with `--chars` set to its length): a terminal command types itself once, then its output (`.typed-out`) appears. At rest, and under reduced motion, it is plain text.
- **Terminal** (`src/components/Terminal.astro`, styles in `src/styles/terminal.css`): a light terminal island, as on the reference.
  - **Markup.** A `figure.island.term` with an `aria-label`:
    - a caption bar (`figcaption.island-bar.t-bar`): a mono label title, a 2px `--term-blue` rule on the left and a live dot;
    - a screen (`.t-screen`) of steps, each a `kbd.t-cmd` command after an `aria-hidden` `~ $` and a `samp.t-out` of lines, with tones `.t-dim`, `.t-green`, `.t-red`, `.t-amber`, `.t-blue` and `.t-bold`. The screen may also hold pixel scenes (`.t-scenes`), or a TUI (`.t-tui`): a stack of `.t-frame` boards with todo, doing and done columns and a selected row (`.t-sel`, `--term-sel`). Only the last frame (`.t-final`) shows outside a playing loop; the others are `aria-hidden`;
    - a caption strip (`.island-foot.t-foot`): a mono label and, with JS, a `[ click to type ]` hint.
  - **Content.** The home page has no content of its own; see README "Content". Every transcript is printed at build time by the canned session in `src/lib/terminal.ts` from `terminal.json`: the persona, a small file tree, each canned tool (its help, subcommands, completions and TUI frames), the journey scenes, the demos, and the help text. The sections beside the panes come from `home.json`, the header and footer from `site.json`, the repos from `projects.json`. It is real DOM text, so the final frame is there without JS and under reduced motion. Pixel scenes are inline SVG (`PixelScene.astro`, 24x18 maps, `role="img"` with alt text, `--px-*` fills). A table TUI (`.t-table`, a tool's `frames`) wraps and stacks on narrow panes.
  - **Layouts.**
    - *Standalone:* one pane on its own (the home page's "try it" terminal).
    - *Beat:* a pane in a `.split-media` beside its `.split-prose`, sticky within its row. In `.split.story` this is the static layout from 64rem up: each pane sits beside its own chapter.
    - *Story* (`.split.story`, needs the script, see "Motion"): the panes share one sticky cell in the left column, and the script shows the pane for the section most in view (`.is-active`). The first starts centred over both columns and slides left as the page scrolls. Each chapter's text stays sticky beside it. Without JS, or with reduced motion, the beat layout applies.
    - Below 64rem every pane sits inline above its prose, never sticky.
  - **Interactive layer** (home page only, ADR 0008 and Amendment 1): `src/scripts/terminal.ts`.
    - **Opening the prompt:** a reader clicks a pane, or presses Enter on it. The loop pauses where it is and a prompt appears below the frame.
    - **Accessibility:** a visually hidden label on the input, and an `aria-live="polite"` log. Esc leaves. Tab completes; on an empty line, or when nothing matches, Tab moves on.
    - **The input:** it looks like a terminal line, with no box and no outline. Its focus cue is a block cursor (`.t-block`), solid while focused and hollow when not. The focused pane's caption bar also turns slate (`--term-bar-on`, 5.5:1 against the resting bar). The pane itself keeps the site's focus ring.
    - **Commands:** `help`, `ls`, `ll`, `cd` (the prompt shows the cwd), `cat`, `whoami`, `notes …`, `./my-journey.sh`, `clear` and `history`.
    - **Keys:** readline keys Ctrl+L/A/E/W/U and Alt+←/→, and ↑/↓ for history. Cmd/Meta combinations are never intercepted.

## Motion

CSS only, apart from two kinds of script. The two tiny inline theme scripts on every page (`docs/decisions/0009-theme-script.md`) only save and apply the theme. The only other client JavaScript is the home-page terminal's script (`docs/decisions/0008-home-terminal-js.md` and its Amendment 1). It is the demo controller and the mock terminal:
- it picks the section most in view, restarts that section's CSS loop by re-adding a class, and pauses or resumes it with `animation-play-state`;
- clicking a pane, or pressing Enter on it, pauses the loop and adds a prompt with canned output.

JS never animates frame by frame and never maps scroll position to a frame. The mock terminal respects reduced motion. CV pages and every other page ship no JavaScript beyond the theme scripts. Every animation is declared inside `@media (prefers-reduced-motion: no-preference)`, so with reduced motion nothing moves.

- **Rise and fade:** `.reveal` lines (opening label, paragraph, metadata) fade in and rise by `--rise` (6px), staggered by `--stagger` (90ms) through `.d1`-`.d6`.
- **Focus-in:** the `h1` comes into focus from a slight blur.
- **Panel enter:** islands fade in and settle (a small rise and scale).
- **Cursor:** the terminal cursor blinks (`--blink` 1.1s, stepped).
- **Typed line:** a `.typed` terminal command types itself once (`--duration-type` 1.2s, one step per character) after the panel enters; its `.typed-out` output then appears.
- Durations: `--duration-enter` 700ms with `--ease-out`; `--duration-fast` 150ms for colour fades on links.
- **Terminal loops:** each pane's demo is a loop on its own timer: a time-based `steps()` clock, `@property --tick`, on `.t-screen`, one tick per `--term-tick` (70ms) and `--loop` ticks a loop.
  - Every part of the demo appears at its tick (`--t`, planned by `buildLoop`). A command types one character a tick, a pixel scene wipes in over eight ticks, and a TUI frame shows from its start tick to its end tick.
  - While a loop plays, every part keeps its room, so the pane never changes size. When paused, unshown parts fold away under the prompt.
  - Outside a playing loop, and under reduced motion, `--tick` sits far past every part, so the final frame shows.
  - Scrolling never moves a loop: no demo uses a scroll or view timeline.
- **Terminal story:** needs the script, motion allowed, and 64rem or wider. With `animation-timeline: scroll()` support, the first pane slides from the centre into the left column and the first chapter fades in as the page scrolls. This is layout motion only. The page-scroll timeline is set through a custom property (`--t-page`), so the CSS minifier cannot fold it into the `animation` shorthand. Panes swap with a `--duration-fast` fade.

## Tokens

All in `src/styles/tokens.css`. Components use only these (stylelint: `scale-unlimited/declaration-strict-value` for colour, font family, font size, margin, padding, gap and box-shadow; `color-no-hex`; gradient functions only in `paper.css`). See ADR 0007.

- **Type scale:** `--text-label` 11/18rem, `--text-small` 0.84rem, `--text-detail` 0.95rem, `--text-body` 1rem, `--text-h3` 1.22rem, `--text-h2` 1.5rem, `--text-h1` 1.875rem, `--text-section` = `--text-h1` (split section headings; never larger than the page `h1`). Weights `--weight-body` 450, `--weight-strong` 600. Leading `--leading-body` 1.55, `--leading-tight` 1.2. Tracking `--tracking-label` 0.12em.
- **Families:** `--font-serif` (the pick), `--font-serif-brygada`, `--font-serif-newsreader`, `--font-serif-source` (the candidates), `--font-mono`; roles `--font-body`, `--font-display`, `--font-ui`.
- **Spacing scale:** `--space-1` 0.25rem, `--space-2` 0.5rem, `--space-3` 0.75rem, `--space-4` 1rem, `--space-5` 1.5rem, `--space-6` 2rem, `--space-7` 3rem, `--space-8` 4rem; `--measure` 34rem; `--measure-wide` 60rem; `--gutter`.
- **Colours:** the table above. **Paper:** `--grid-cell` 20px, `--grid-minor-step`, `--grid-cross-arm`, `--grid-minor`, `--grid-major`, `--grid-cross`, `--paper-vignette`, `--paper-top-wash` and `--paper-fade`.
- **Borders:** `--border-width` 1px, `--border` (hairline in `--line`), `--border-strong`.
- **Radii:** `--radius-0` 0, `--radius-1` 2px, `--radius-2` 4px. Nothing rounder.
- **Shadow (this site's rule):** `--shadow-focus` only (the focus ring). This site's pages use **no drop shadows**: islands and panels are separated by hairline borders, never by shadows. How the design critic scores a shadow on a candidate page is set in `evals/design-critic/rubric.md`.
- **Terminal:** `--term-bg` (= `--paper-cool`), `--term-fg` `#394352` (8.8:1), `--term-dim` `#5d636b` (5.4:1), `--term-green` `#33684f` (5.7:1), `--term-red` `#962a3e` (6.9:1), `--term-amber` `#7d6206` (5.1:1), `--term-blue` (= `--link`, 5.7:1), `--term-bar` `#e9edf0`, `--term-foot` (= `--paper-raised`), `--term-cursor`. Every text colour meets AA (at least 4.5:1, ratios on `--term-bg`) on the bar, the screen and the strip. Also `--font-term`, `--text-term` 0.8rem, `--text-term-small` 0.72rem, `--leading-term` 1.5, `--term-h` (the story pane's height, `clamp(22rem, 100vh - 8rem, 28rem)`), `--term-tick` 70ms (one loop tick), `--term-bar-on` and `--term-bar-on-fg` (the focused pane's caption bar, = `--term-blue` and `--term-bg`), `--term-sel` and `--term-sel-fg` (the TUI's selected row, 5.7:1), and `--term-story-gap` (= `--space-7`). The story container `.page-story` is 72rem wide.
- **Pixel scenes:** `--px-*` (sky, cloud, sun, rose, peach, stone, stone-dark, lamp, ink, cream, wood, wood-dark, teal, blue, grass, grass-dark, orange, snow). These are soft pastels, decorative only and never used for text. None is purple.
- **Motion:** `--duration-fast` 150ms, `--duration` 400ms, `--duration-enter` 700ms, `--stagger` 90ms, `--rise` 6px, `--blink` 1.1s, `--duration-type` 1.2s, `--ease`, `--ease-out`. Nothing animates under `prefers-reduced-motion: reduce`.

## Never

- Tailwind defaults, or any CSS framework or component kit (Tailwind, Bootstrap, Bulma, shadcn, daisyUI; checked by `scripts/check-deps.ts`).
- Decorative colour gradients: gradient heroes, buttons, text or fills. Structural gradients that draw the paper grid and vignette (`paper.css`) are the only exception, and stylelint allows gradient functions nowhere else.
- An oversized hero, or a giant centred headline.
- Emoji icons, and stock icon sets.
- Generic card grids, and, on this site's pages, drop shadows on cards or panels (see "Shadow").
- Client-side JavaScript, including for motion. The exceptions are the tiny theme scripts (ADR 0009) and the home-page terminal's script (see "Motion"): it starts, restarts and pauses CSS loops and runs the mock terminal, but never animates anything itself.
- Purple or indigo accents.
- Pure black text or a pure white background.
- Third-party names, logos or marks on the built site.

## Fonts

All fonts are SIL OFL 1.1, self-hosted from `public/fonts/<family>/` with each family's `OFL.txt` beside it. There is no font CDN at runtime. Sources: the serif candidates from the `google/fonts` GitHub repository (`ofl/<family>/`), Departure Mono 1.500 and Commit Mono 1.143 from their GitHub releases. Each was subset to Latin (Basic Latin, Latin-1, Latin Extended-A and common punctuation) and converted to woff2 with fontTools `pyftsubset`. None has a Reserved Font Name.

Serif candidates, compared on `/_fonts/` (the same CV-like block in each, unlinked from the site) and beside the reference by `scripts/font-compare.ts`:

| Candidate | Why it was a candidate |
|---|---|
| Brygada 1918 | An old-style revival of a 1918 Polish face, contemporary with Plantin (1913): sturdy, warm. |
| Newsreader | Old-style text face for reading on screen: slightly condensed, robust, large x-height. |
| Source Serif 4 | Fournier-style transitional with optical sizes: robust and very legible. |

**The pick: Newsreader** (`--font-serif: var(--font-serif-newsreader)`). The design critic scored all three candidates 90 out of 100 against the reference (claude/sonnet, the calibrated critic), so its score did not separate them; the tie was broken by looking at the candidates beside the reference at 390 and 1280px. Newsreader is the closest to the reference's Plantin: a narrower set width and lighter, even colour on the page, a similar large x-height, and an italic with the same calm, slightly condensed shape for display headings. Brygada 1918 sets noticeably wider and darker; Source Serif 4 is a wider transitional face with a more modern feel. Plantin itself could be bought later.

Swapping fonts is a token change only: point `--font-serif` at another candidate token (or a bought Plantin) in `tokens.css`.

## Credits

pi.dev is the visual reference for this design. The colour and size values marked `(ref)` in `tokens.css` were observed on pi.dev's public stylesheet (light theme). They include the paper, ink, link and grid colours, the 18px root, the label size and tracking, the body weight and leading, and one motion duration. That stylesheet is not published under a licence, so nothing from it is copied as code. The values are reused only as plain colour and size facts. Every rule, technique and file in `src/styles/` is this site's own, including the grid (drawn with conic and linear gradients of our own), the islands and the motion. No third-party name, logo or mark appears on the built site. See `NOTICE`.
