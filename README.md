# Spellfuse

A cozy, turn-based card battler of elemental magic, played in the browser against AI opponents.
Mages of the woodland vale of Hollowmere combine their cards in two ways:

- **Spell Fusion:** cast two spells as one, and their elements set off a Reaction.
- **Unit Infusion:** pour a spell into a unit. Infusing two different elements makes it **Ascend**.

- **Modes:** Quick Match (6 starter decks) and **Arena Draft** (draft 30 cards, play until 7 wins or 3 losses).
- **AI opponents:** Easy / Normal / Hard. The AI runs in a Web Worker and only sees what a player could see.
- **Cards:** 120 cards across Fire, Water, Earth, Air and Arcane, plus heroes and tokens, all in a JSON database (`content/`).
- **Art:** every card has an image prompt. Until you add an image, a styled text placeholder is shown.

## Getting started

Tools are pinned with [mise](https://mise.jdx.dev) (`mise.toml`: Node 26, pnpm 12).

```bash
mise install        # Node + pnpm
pnpm install
pnpm dev            # → http://localhost:5173
```

## Commands

| Command                                    | What it does                                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm preview` | Run, build and serve the app                                                                          |
| `pnpm test`                                | Rule tests, content tests, AI fuzz (300+ games)                                                       |
| `pnpm lint` / `pnpm typecheck`             | Biome lint + format check / TypeScript                                                                |
| `pnpm cards:check`                         | Validate the card database, point budget, starter decks, image status                                 |
| `pnpm cards:patch patch.json`              | Apply `{ "card-id": { "field": value } }` changes to the card files                                   |
| `pnpm cards:prompts`                       | Write `content/PROMPTS.md` + `prompts.csv` for missing images (`--all` for every image)               |
| `pnpm sim`                                 | AI-vs-AI balance report → `reports/` (`--mode decks\|arena\|ladder`, `--games N`, `--set rule=value`) |
| `pnpm tsx scripts/build-decks.ts --tune`   | Rebuild the starter decks, choosing the most balanced build by simulation                             |
| `pnpm smoke`                               | After `pnpm build`: drives the real UI in your installed Chrome (headless) and saves screenshots      |

## Project layout

Files are kept small (a test fails if any source file passes 160 lines), so each folder is split by responsibility.

```
content/cards/<element>/<id>.json   one JSON file per card; tokens in content/tokens/  (see content/README.md)
content/*.json                      heroes, elements + Reactions, rules, starter decks, art style
public/art/                         card / hero / token images go here
docs/RULES.md, docs/BALANCE.md      rules, balance method and simulation results

src/engine/         rules engine (pure TypeScript, deterministic, no DOM)
  index.ts          public API: newGame, applyAction, viewFor, queries
  actions/          one file per player action (playUnit, castSpell, fuse, infuse, attack, …)
  effects.ts, targeting.ts, primitives.ts, unitOps.ts   effect resolution
  resolution.ts, turn.ts, setup.ts, view.ts             cleanup + glyphs, turn structure, setup, hidden info
  queries/          read-only helpers (refs, costs, targets) used by the AI and UI
  types/            game state, actions, events
src/content/        schema/ (zod), raw.ts (loads content/), db.ts, rules-text generator, image prompts
src/ai/             index (chooseAction), greedy / beam players, evaluate, candidates/, deck builder, draft
src/balance/        point budget: budget, effectValue, score
src/sim/            AI-vs-AI runner, simulator (args, modes, stats, report), matchup win rates
src/modes/          Arena run logic
src/ui/
  store/            zustand slices (navigation, settings, battle, draft, presentation, arena) + AI turn loop
  battle/           battle screen components, controller hook, action "drafts", battle log
  screens/          menu, quick, arena, library, settings, howto (one folder each)
  components/       card/, unit/, hero/ and shared game visuals
  kit/              Button, Panel, Chip, Segmented, Page, Overlay, Toast, layout helpers
  styles/           global design tokens and element colors (component styles are *.module.css)
src/i18n/           English UI + rules text (translation-ready)
scripts/            cards-check, cards-prompts, patch-cards, sim, build-decks, smoke/ (browser test)
```

## Playing

- **Your turn:** click a card in your hand to see what you can do with it: Play / Cast / Overcharge / Fuse… / Infuse / Set Glyph. You can also drag a card onto the table.
- **Attacking:** click a glowing unit, then its target.
- **Controls:** right-click or **Esc** cancels, **E** ends the turn, keys **1–9** select hand cards.
- **Library:** browse all cards, filter by missing art, and copy any image prompt.
