# Fusion Altar: two-step fusion with a left-side altar

## Context

Spell fusion is hard to discover. Today you must click a spell, choose "Fuse…" and pick a second card before anything is cast. A modal `FusionTray` then opens in the centre of the board. Nothing on screen tells you fusion exists or that it's still available this turn.

The new design:

- **Passive altar.** A Fusion Altar sits on the left edge of the table. It is quiet by default.
- **Charge on cast.** After you cast a spell normally, the altar lights up in that spell's element, with an element-specific animation.
- **Show the options.** The altar lists every element that would complete a Reaction with it: element icons → Reaction name → effect. Elements you hold in hand are highlighted.
- **Optional second spell.** If you cast a second spell as a fusion, it costs 1 less and the Reaction fires. You can also ignore the altar entirely.
- **Clearer card actions.** The action buttons shown above a selected spell get a game-styled look.

Total cost stays "sum − 1" and the order stays A → B → Reaction, so balance is unchanged.

## Engine (two-step fusion)

- `src/engine/types/state.ts`: add `PlayerState.altar: { cardId: string; element: Element } | null`.
  - Initialise it in `setup.ts` and reset it in `turn.ts` `startTurn` (next to `fusionsThisTurn = 0`).
  - Check that `src/engine/clone.ts` copies it.
- `src/engine/types/action.ts`: `castSpell` gets optional `fuse?: boolean; reactionTarget?: TargetRef; prism?: string`.
- `src/engine/actions/castSpell` (the existing cast handler):
  - **Without `fuse`:** after a spell resolves without being countered, set `altar = { cardId, element }` when all of these hold:
    - the spell can fuse (`!noFuse`, cost > 0);
    - `fusionsThisTurn < fusionsPerTurn`.

    A later plain cast replaces the altar, so it always holds the last spell cast.
  - **With `fuse`:**
    - Require an altar and a spell that can fuse.
    - Cost = `max(0, spellCost − rules.fusionDiscount)`.
    - Find the Reaction with `reactionKeyFor(altar.element, def.element)` and `reactionFor` (Prism needs `prism`).
    - Pay, set `fusionsThisTurn++` and `altar = null`.
    - Emit the existing `fusion` event (`a = altar.cardId`, `b = cardId`), so the current collision spotlight, sound and history are reused.
    - Glyphs → B resolves → `reaction` event + its effects (reuse the Reaction-applying code from `actions/fuse.ts`; extract a shared `applyReaction` helper) → `afterSpells`.
    - A counter on B cancels the Reaction, but the fusion is still used up (same as today).
- Add `spellFusionCost(db, p, inst)` to `src/engine/queries/costs.ts` and export it.
- **Bug fix:** add `'harvest'` to `ELEMENT_ORDER` (`costs.ts:20`). Without it, every Harvest pair gives the wrong key (`harvest+fire` instead of `fire+harvest`).
- Keep the atomic `fuse` action: the AI and simulator use it, and its result is the same.
- AI: in `src/ai/candidates/`, add `castSpell{fuse:true}` candidates when `altar` is set, so the AI also uses the new path.

## UI

### New `src/ui/battle/altar/` (each file ≤160 lines, per `src/repo/fileSize.test.ts`)

- **`FusionAltar.tsx`:** absolutely positioned at the left edge of `.table`, centred vertically over the lanes, mounted in `BattleScreen.tsx` after `<Lanes/>`. It has three states (`data-state`):
  - `idle` (myTurn, no altar, fusion not used): a dim stone ring with a faint breathing glow. The tooltip/caption reads "Cast a spell to charge the Altar".
  - `charged`: `data-el` = the altar's element. A glowing core shows `ElementIcon` and the name of the charged spell. A combo list slides out (`sf-slide` + `data-stagger`).
  - `spent` (fused this turn) or the opponent's turn: greyed out with "Fused this turn" or no caption. When a fusion resolves, it plays a one-off burst in both elements' colours (`--el-a` / `--el-b`).
- **`AltarCore.module.css`:** a different idle animation for each element, keyed by `[data-el]`:
  - fire: flicker or tongues
  - water: ripple rings
  - earth: heavy pulse with a slight shake
  - air: rotating swirl
  - nature: petals opening
  - silk: spinning thread ring
  - harvest: swaying grain
  - arcane: prism hue shimmer

  Respects `:root[data-motion="off"]`. Colours come from `src/ui/styles/elements.css`.
- **`AltarCombos.tsx`:** for the charged element, list every partner element (the 7 core elements plus Arcane as the wildcard). Each row shows the `ElementIcon` pair → Reaction name (localised via `applyCardLocale`) → a short `reactionText`.
  - Rows for elements you hold as a fusable, affordable spell are lit, with the discounted cost.
  - Other rows are dimmed but still readable, so players learn the table.
  - Hovering a lit row highlights the matching hand cards (re-use `data-candidate` via a small `altarHover` field in the battle controller).
- **`altarQueries.ts`:** `altarCombos(db, game, HUMAN)` returns `{ element, reaction, inHand: uid[], cost }[]`. It is built on `reactionKeyFor`/`reactionFor`, `spellFusionCost` and `hasTargets` from `chips.ts`.

### Card actions (`chips.ts`, `CardActions.tsx`)

- Remove the up-front "Fuse…" chip.
- When the altar is charged and the selected spell can fuse, show a highlighted primary chip, "Fuse → {Reaction} ({n})", with both element icons, next to a plain "Cast ({n})". This keeps the choice not to fuse.
- `ChipSpec` gets an optional `icon` and `tone` (`cast | fuse | overcharge | infuse`).
- New `ActionRune.module.css` (rune-like dark-glass buttons, a cost gem, a tint per tone, element glow for fuse) replaces the plain `Button`.
- The reason a chip is disabled shows as a small caption.
- The draft kind `castSpell` gets a `fuse?: boolean` flag. `toAction` passes `fuse`/`prism`, and `nextStep` adds the `prism` step (arcane+arcane) and the optional `reactionTarget` step for fused casts.
- Hand cards: when the altar is charged, fusable spells get a small element-tinted "fuse" badge (in `Hand.tsx`).

### Removals

- Delete `FusionTray.tsx` and `.module.css`.
- Remove the `kind: 'fuse'` draft path in the UI (`drafts/types.ts`, `nextStep.ts`, `toAction.ts`, `queries.fusionPartners`, `secondSpell` handling in `BattleContext.tsx`/`Hand.tsx`/`useBattleKeys.ts`).
- `PrismPicker` switches to the new cast-with-fuse draft.

### Narrow screens

Below 700px the altar collapses to its core orb (no list). Tapping it opens the combo list as a popover.

## Text and docs

- New `ui.json` keys in en/ru/pl: `altar.title`, `altar.idle`, `altar.charged` ("Next spell fuses with {{name}}"), `altar.spent`, `altar.inHand`, `altar.discount`, `chip.fuseWith` ("Fuse → {{reaction}} ({{n}})").
- Update `howto.fusion` and the rules text. RU example: «Раз в ход, после заклинания, Алтарь слияния заряжается. Следующее заклинание можно слить с ним: оно стоит на 1 меньше, а затем срабатывает Реакция пары.»
- Update `docs/RULES.md` (fusion section) and `README.md` if it mentions fusion.

## Verification

- `mise x -- pnpm test`. New engine tests in the existing engine test folder, using `testkit` and `testcards`:
  - casting a spell charges the altar;
  - a fused cast costs −1, emits `fusion` + `reaction` (e.g. fire+water → `steam`), sets `fusionsThisTurn=1` and clears the altar;
  - a second fusion in the same turn is rejected;
  - the altar resets on the next turn;
  - a `noFuse` spell or a 0-cost spell does not charge;
  - a plain cast replaces the altar;
  - Harvest pairs resolve (`fire+harvest`);
  - Arcane+Arcane needs `prism`.
- Plus `locales.test.ts`, `fileSize.test.ts`, typecheck and lint.
- Run the app (run skill / dev server) and play a turn:
  - the altar is idle;
  - cast a Fire spell → it charges with the fire animation, and the combo list shows Steam, Magma and so on, with hand matches lit;
  - select a Water spell → the "Fuse → Steam" chip shows the discounted cost;
  - fuse → the collision spotlight, the altar burst, then "spent";
  - the next turn → idle again.
  - Check the opponent turn, the 700px width and motion-off.

## As built (2026-12-17)

Where the build differs from the plan above, or adds to it:

- **Altar timing:** the Altar also empties when its owner's turn ends, so it never looks
  charged during the opponent's turn. During the opponent's turn the orb shows _their_ Altar,
  because the AI fuses through it too.
- **Counters:** a countered plain cast doesn't charge the Altar. A countered fused cast still
  uses up the turn's fusion, and its Reaction doesn't fire.
- **Combinations list** (`altar/AltarCombos`, `ComboRow`, `OtherPairs`, data in `altarQueries.ts`):
  - There is one row per Reaction. Arcane spells join the pair they stand in for, so a Fire
    Altar lists Glimmer under Blaze.
  - It opens by itself only when your hand can complete a pair, and only once the cast's
    spotlight has finished.
  - It steps aside while a card is raised, because the card's Fuse rune shows the same
    information.
  - Clicking the orb or × opens or closes it for the rest of the turn. A phone starts closed.
- **Hand:** spells that can fuse get a ring and badge in both colors of their pair
  (`altar/FuseMark`). Pointing at a list row makes its spells' rings pulse. A spell that only
  fits your mana as a fusion counts as playable.
- **Action runes** (`ActionRune`, `chips.ts` / `chipSpec.ts` / `spellChips.ts`):
  - The Fuse rune spans the row. Its note is the Reaction's effect, and its gem shows the old
    cost struck through.
  - Overcharge for a fused cast is the small ⚡ part of the Fuse rune.
  - The Cast note says whether casting charges the Altar or takes its place.
- **Element motion:** split across `AltarFx.module.css` and `AltarFxMore.module.css`. Both
  are imported by name, because a CSS Module imported only for side effects is dropped from
  the production build.
- **Smoke test:** `scripts/smoke` drives the two-step fusion and waits for the Altar's
  `data-state`. The match flow now selects the primary rune, and stops with an error if a
  selected card shows no runes.
