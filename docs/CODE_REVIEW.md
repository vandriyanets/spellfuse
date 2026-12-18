# Code review: quality policy and cleanup (December 2026)

A review of the whole codebase (engine, content, balance, AI, simulator, audio, UI, scripts) for
low-quality patterns: magic numbers, cryptic names (`a`, `c`, `i`, `s`), long functions, non-null
assertions, raw colors. The outcome is a written policy, static checks that enforce it, and a cleanup of
every existing finding.

## The policy

[`CLAUDE.md`](../CLAUDE.md) holds the rules for people and agents: names, numbers, design tokens, strings
and i18n, function shape, types, structure, React, and how to prove a refactor didn't change behavior.

What enforces it:

| Where                         | What                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `biome.json`                  | Errors for: magic numbers, single-letter and cryptic names (`useNamingConvention` with an allowlist), `!` assertions, nested ternaries, missing braces, parameter reassignment, file names, cognitive complexity > 15, functions > 50 lines, > 4 parameters, `console.log` outside `scripts/`, shadowing, `any`, evolving types. Tests may use literal numbers and long `describe` blocks. |
| `tsconfig.json`               | Added `noUncheckedIndexedAccess`, `noImplicitReturns`, `noImplicitOverride`, `allowUnreachableCode: false`, `erasableSyntaxOnly`, `noUncheckedSideEffectImports`.                                                                                                                                                                                                                          |
| `src/repo/fileSize.test.ts`   | Source files ≤ 160 lines (existing).                                                                                                                                                                                                                                                                                                                                                       |
| `src/repo/cssTokens.test.ts`  | New. No raw colors, numeric `z-index` or `cubic-bezier()` outside `src/ui/styles/`; no raw colors in UI TypeScript; shared keyframes only through `var(--anim-*)`.                                                                                                                                                                                                                         |
| `src/repo/i18nParams.test.ts` | New. Every literal `t('key', {…})` call passes each `{{placeholder}}` its English text needs.                                                                                                                                                                                                                                                                                              |
| `pnpm check`                  | Biome + TypeScript + all tests. The definition of done.                                                                                                                                                                                                                                                                                                                                    |
| `.claude/settings.json`       | Claude Code hooks: every edited `.ts/.tsx/.css/.json` file is checked by Biome at once (the agent sees the errors), and lint + typecheck run before the agent finishes.                                                                                                                                                                                                                    |

## Findings: before and after

Counted on the commit before the cleanup (`6a7e032`) with the new configuration, over `src/` and
`scripts/` (277 TypeScript files, 88 component CSS files).

| Finding                                                             |   Before |            After |
| ------------------------------------------------------------------- | -------: | ---------------: |
| Short or cryptic names (`useNamingConvention`)                      |     1585 |                0 |
| Magic numbers (`noMagicNumbers`)                                    |      740 |                0 |
| Blocks without braces (`useBlockStatements`)                        |      637 |                0 |
| Non-null assertions `!`                                             |      220 |                0 |
| Nested ternaries                                                    |       34 |                0 |
| Cognitive complexity > 15                                           |       32 |                0 |
| More than 4 parameters                                              |       22 |                0 |
| Functions over 50 lines                                             |       14 |                0 |
| Shadowed names                                                      |        3 |                0 |
| TypeScript errors under the stricter flags                          |        2 |                0 |
| Raw colors in component CSS (hex 379, `rgb()` 301)                  |      680 |                0 |
| Numeric `z-index` / `cubic-bezier()` in component CSS               |  48 / 13 |            0 / 0 |
| Raw colors in UI TypeScript                                         |       58 |                0 |
| Cryptic CSS custom properties (`--hk`, `--k`, `--s`, `--g`, `--i`…) | 22 names |                0 |
| Copies of the same `spin` keyframes                                 |        4 | 1 (`motion.css`) |

How the numbers were named:

- **Game rules** stay in `content/rules.json` (`db.rules`); helpers such as `roundOf()` and
  `turnsPerPlayer()` replace copies of `turn / 2`.
- **Tuning tables**: `src/ai/weights.ts` (unit, keyword, hero health, weapon, glyph, search and mulligan
  weights) and `src/balance/weights.ts` (the point budget).
- **UI timings and motion**: `src/ui/motion.ts` (feedback timings, pick delays, easing curves) and named
  recipe objects per component (`const ENTRANCE = { slidePx: 70, … }`); `src/ui/units.ts` for percent,
  degree and millisecond conversions.
- **Sound**: cue definitions use named fields (`fx({ variants: 3, volume: 0.45 })`), and synth recipes are
  data objects.
- **Colors**: 274 palette tokens in `src/ui/styles/palette/*.css`, named `<family>-<lightness %>`
  (`--gold-71b`, `--brown-15-soft`), with `-rgb` channel variants for translucent use. Every value was
  kept exactly: an automated check resolved all 862 color references in the component CSS back to their
  original values. TypeScript colors (SVG attributes, sprites) moved to `src/ui/styles/palette.ts`.
- **Stacking and easing**: a `--z-*` scale in `global.css` (same order as before) and `--ease-*` curves
  in `motion.css`.

Large functions were split by responsibility, for example `applyEffect` (one handler per effect),
`effectValue` (one valuer per action), the AI candidate generator, the battle slice and the history
builder. Functions with many parameters take an options object; boolean flags became named options
(`addCardToHand(…, { echo: true })`). Copied logic now goes through one helper: `canFuse()`,
`handCardOf()`, `playerConfigOf()`, `heroOf()` / `cardOf()` (fail loudly instead of `!`), `signed()`,
`END`, `isOver()`, `findUnit()`, and a shared CLI argument parser for the scripts.

## Bugs found and fixed

1. **Silk cards sorted first** in the card pool (Library, draft offers): the element order had no `silk`.
2. **Arena draft rarity fallback** advanced once per card instead of once per missing rarity, so offers
   fell back to the wrong rarity.
3. **Engine errors in English for Russian and Polish players.** The engine now reports a code
   (`fail('notEnoughMana')`) and the UI translates `ruleError.<code>`; a test checks all 37 codes in all
   three languages.
4. **The AI worker swallowed errors**: a crash silently ended the AI's turn. It now logs the error first.
5. **AI glyph values cached by card id only**, so they went stale when another content database was
   loaded (balance overrides, `pnpm sim --set`). The cache is now per database.
6. **`SF_AGGRESSION` could become `NaN`** from a bad environment value; it is validated now.
7. **Simulator CLI options were cast without checks**; they are validated against the allowed values.
8. **An incomplete action draft could be sent** (`draft.target!`); converting a draft now returns
   nothing until it is complete.
9. **Shared animations never ran.** CSS Modules rename bare animation names, so the 23 component rules
   using `sf-pop`, `sf-fade`, `sf-rise`, `sf-drop` and `sf-slide` from `motion.css` pointed at keyframes
   that didn't exist. They now go through `var(--anim-*)`, and the token guard test catches a bare name.
10. **Saved data was trusted blindly**: settings and the Arena run were loaded with an unchecked cast. They
    are validated with zod now; a save that doesn't match is ignored (with a warning) instead of
    half-loading.
11. **Refs written during render** (`useBattleKeys`, `usePick`, `SeasonDial`) moved into effects or
    state, as React requires.
12. **Dead code removed**: `DeckSummary` (component and CSS, never imported), `keywordLabel`, and others.

## Deliberate behavior changes

- `pnpm sim --mode arena` gives a different report because of fixes 1 and 2. Re-introducing both bugs
  reproduces the old report exactly. `pnpm sim --games 60 --seed 1` (decks mode) is byte-identical.
- The Library and draft list Silk cards in their element's place.
- The entrance animations from fix 9 now play (menus, pages, overlays, prompt bar, badges). The smoke
  test waits for finite animations to finish before each screenshot.
- Rule-error toasts appear in the player's language.

Everything else was checked to be unchanged: the rules text of every card in English, Russian and
Polish, every card's balance score, the greedy deck builds, the synthesized sound files (byte-identical
WAVs) and the browser smoke test (screenshots compared side by side).

## Open questions (not changed)

These look like rule or design decisions, so they were left as they are:

- `bounceUnit` returns a unit to a full hand without the hand-limit `burn` event that drawing emits.
- The AI uses two different Prism lists, `FUSION_PRISMS` and `INFUSION_PRISMS`
  (`src/ai/candidates/types.ts`).
- Keyword values differ between the point budget and the AI evaluation (Guardian 1 vs 1.2, and others).
- The palette has 45 groups of near-identical shades (for example six almost-black browns,
  `--brown-5a` to `--brown-5f`). Merging them would change pixels slightly, so it is left for a design
  pass.
- The decks simulation shows a 57% first-player win rate against a 47–53% target (a balance question).
- `BattleContext`'s value isn't memoized; that only pays off once its consumers are memoized too.
