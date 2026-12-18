# Spellfuse: code rules for agents

These rules are enforced by `biome.json`, `tsconfig.json` and the guard tests in `src/repo/`
(file size, design tokens, i18n placeholders). Run `pnpm check` (lint + typecheck + tests) before you
call any task done. Claude Code hooks (`.claude/settings.json`) lint every file you edit and run lint +
typecheck when you stop; when they report a problem, fix it.
`pnpm lint:fix` applies Biome's safe fixes and formatting.

## Hard rules

1. **Names.** No single-letter names. The only exceptions: `x` / `y` (coordinates), `_` (unused),
   `t` (the i18n translate function) and single-capital generic type parameters (`T`).
   Use `index` / `cardIndex`, not `i`; `(left, right)` in sort comparators; `event`, `error`.
   Use domain words: `player`, `unit`, `card`, `attacker`, `state`, not `p`, `u`, `c`, `s`.
   One meaning per name: `player` is a `PlayerState`, `pid` a `PlayerId`, `def` a `CardDef`,
   `inst` a `CardInst`. Allowed short words: `id`, `uid`, `pid`, `db`, `ctx`, `rng`, `ms`, `px`,
   `ui`, `ai`, `fx`, `ref`, `def`, `opts`, `props`, `args`, `env`. Spell everything else out.
2. **Numbers.** No literal other than `0`, `1`, `-1`, `2` in logic. Name every other number: an
   `UPPER_SNAKE` const with a unit (`_MS`, `_PX`, `_DEG`), or a named field in a data table
   (`{ min: 2, max: 5 }`, not `[2, 5]`). Game rules come from `db.rules` (`content/rules.json`) and
   are never copied into code. AI weights: `src/ai/weights.ts`. Balance weights: `src/balance/weights.ts`.
   UI timings: `src/ui/motion.ts`. Unit helpers: `src/ui/units.ts` (`percent`, `toRadians`…).
   Tests may use literal numbers.
3. **Design tokens.** Raw values live only in `src/ui/styles/**` (`src/repo/cssTokens.test.ts`).
   - Colors: theme tokens in `global.css` (`--ink`, `--gold`, `--on-dark`…), element colors in
     `elements.css` (`--el` from `data-el`), and the palette in `styles/palette/*.css`, named
     `<family>-<lightness %>` (`--gold-71b`, `--brown-15-soft`). Translucent: `rgb(var(--black-rgb) / 0.4)`.
     Reuse the nearest existing token; add a new one to the right palette file only if none fits.
     Muted storybook palette only. Colors TypeScript needs (SVG attributes, sprites) are in `palette.ts`.
   - Stacking: `var(--z-lift-2)` inside a component, `var(--z-toast)`-style layers across the screen.
   - Easing: `var(--ease-pop)` etc. in `motion.css` (TS mirrors in `src/ui/motion.ts`).
   - Shared keyframes (`motion.css`): `animation: var(--anim-pop) 0.3s`. A bare `sf-pop` is renamed by
     CSS Modules and silently never runs.
   - CSS custom properties get descriptive names (`--fan-offset`, `--face-w`), not `--k` / `--s`.
     Only `--x` / `--y` / `--dx` / `--dy`, `--bg` and `--el` stay short.
4. **Strings.** Repeated domain strings come from a constant or union (`TRIGGER_CARD`, `PRISM_KEY`,
   `RULE_ERROR_CODES`). User-facing text goes through i18n in all three locales (en, ru, pl), engine
   errors included: the engine reports a code (`fail('notEnoughMana')`), the UI translates `ruleError.<code>`.
5. **Functions.** At most 50 lines, cognitive complexity ≤ 15, at most 4 parameters (more → an options
   object), no positional boolean arguments (`{ echo: true }`), no nested ternaries, braces on every
   block. Exported functions in `engine/`, `ai/`, `balance/`, `content/` and `modes/` declare a return type.
6. **Types.** No `any`. No non-null `!` (narrow, guard, or use `cardOf` / `heroOf` / `handCardOf`).
   `as` only at a validated boundary, with a comment saying why. No `ts-ignore`.
7. **Structure.** Files ≤ 160 lines (`src/repo/fileSize.test.ts`); split by responsibility. Search for an
   existing helper before writing one: `other()`, `isOver()`, `END`, `findUnit()`, `handCardOf()`,
   `canFuse()`, `playerConfigOf()`, `alternatingPlayer()`, `heroIdFor()`, `roundOf()`, `signed()`.
   No dead code. No `console.*` outside `scripts/` except `console.error` / `console.warn`.
   The engine stays pure and deterministic.
8. **React.** `style={{…}}` holds only CSS variables; layout values go in the module CSS. Don't write refs
   during render. Motion values (springs, delays) are named recipe objects (`const ENTRANCE = {…}`).
9. **Behavior.** A refactor must not change behavior: `pnpm sim --games 60 --seed 1` must produce the same
   JSON report before and after (delete the report files it writes to `reports/`). For UI work, compare
   `pnpm build && pnpm smoke <dir>` screenshots before and after. Call out any deliberate change.

## Never

- Never loosen a lint rule, raise a limit, or add a `biome-ignore` to get a check to pass. Fix the code,
  or stop and ask the user.
- Never stage, commit or push unless the user asks for that action in their current message.
