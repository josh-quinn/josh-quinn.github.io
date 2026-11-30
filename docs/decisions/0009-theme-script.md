# 0009. A tiny inline script for the theme, on every page

Status: accepted (2026-11-30). Owner decision: "when switching pages, the chosen theme should persist across", and dark is the default.

## Context

ADR 0008 allows one JavaScript module, on the home page only. Everything else ships no script, and the CV spec (FR-009, AC-31) forbids any `<script>` on the CV routes and the 404 page.

The site now has a dark theme (dark by default) and a `[ THEME ]` switch. A switch built only from CSS (a hidden checkbox and `:has()`) flips the theme for one page view, but it cannot remember anything, so the choice is lost on the next page. The owner wants the choice to persist across pages.

## Options

1. **CSS only.** No script anywhere. The choice resets on every navigation. Rejected by the owner.
2. **A cookie read by a server.** The site is static: there is no server to read it.
3. **A tiny inline script on every page.** It stores the choice in `localStorage`, and sets `data-theme` on `<html>` before first paint, so there is no flash.

## Decision

Option 3, with limits.

- Every page may carry **two inline classic scripts**, both in `src/layouts/Base.astro`: one in `<head>` that applies the saved theme, and one after the switch that keeps the checkbox in step and saves a change.
- Each is a few lines. They read and write one `localStorage` key (`theme`, either `light` or `dark`) and `document.documentElement.dataset.theme`. They make no network calls, import nothing, use no `eval`, `Function` or `document.write`, and touch no other storage.
- Every `localStorage` access is inside `try`/`catch`. With storage blocked, or with JavaScript off, the page is still dark and the CSS checkbox still switches the theme for that page view.
- **Dark is the default**, whatever the OS prefers. A visitor who chooses light gets light on every page until they choose dark again.
- No other script is allowed outside the home page. The home page keeps ADR 0008's single first-party module.
- This amends ADR 0008 (its "every other page ships no JavaScript") and the CV spec: FR-009 and AC-31 now exclude the theme scripts, and name them.

## How it is enforced

`tests/smoke/design.spec.ts` ("client JavaScript policy"): on every built page, each script must be an inline classic script that mentions `localStorage` and contains none of the forbidden constructs, and there are at most two of them; the home page may add one first-party module. `tests/smoke/theme.spec.ts` covers the behaviour, including storage blocked and JavaScript off.

## Consequences

- The "no `<script>` at all" property of the CV pages and the 404 page is gone. What remains is "no script except the theme script", which is small enough to read in full.
- A content security policy that blocks inline scripts would need a hash for each of the two scripts.
