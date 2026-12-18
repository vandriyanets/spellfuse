# Spellfuse

A cozy, turn-based card battler of elemental magic, played in the browser against AI opponents.
Mages of the woodland vale of Hollowmere combine their cards in two ways:

- **Spell Fusion:** a spell charges the Fusion Altar; fuse your next spell with it, and their elements set off a Reaction.
- **Unit Infusion:** pour a spell into a unit. Infusing two different elements makes it **Ascend**.

- **Modes:** Quick Match (7 starter decks) and **Arena Draft** (draft 30 cards, play until 7 wins or 3 losses).
- **Languages:** English, Russian and Polish (Settings → Language).
- **Sound:** card, magic, combat and interface sounds (Kenney, CC0), volume sliders in Settings, M mutes.
- **Battlefields:** each battle is played on a random field (dungeon, glade, millpond, kiln, library,
  tavern) with its own painting and life: bats and spiders, fireflies, leaping fish, embers, shooting stars.
- **Title screens:** the main menu opens on a random painting of the heroes (campfire, lantern path,
  millpond, briar gate, starfall), slowly drifting with motes of light.
- **AI opponents:** Easy / Normal / Hard. The AI runs in a Web Worker and only sees what a player could see.
- **Cards:** 168 cards across Fire, Water, Earth, Air, Arcane, Nature, Silk and Harvest, plus heroes and tokens, all in a JSON database (`content/`).
- **Weapons:** Bramwell, the Nature mage, equips weapons and attacks with his hero; units hit back.
- **Silk:** Moira, the Silk mage, wraps units in Cocoons (a 1/1 Web Spiderling takes a fallen unit's place) and freezes with Web.
- **Harvest:** Hazel, the Harvest mage, keeps the Wheel of the Year: each season helps her in its own way, and Perennials come back every Spring.
- **Art:** every card has an image prompt. Until you add an image, a styled text placeholder is shown.

## Getting started

Tools are pinned with [mise](https://mise.jdx.dev) (`mise.toml`: Node 26, pnpm 12).

```bash
mise install        # Node + pnpm
pnpm install
pnpm dev            # → http://localhost:5173
```

## Commands

| Command                                    | What it does                                                                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm preview` | Run, build and serve the app                                                                                                           |
| `pnpm test`                                | Rule tests, content tests, AI fuzz (300+ games)                                                                                        |
| `pnpm check`                               | Everything to pass before a change is done: Biome lint + format, TypeScript, all tests (incl. guard tests)                             |
| `pnpm lint` / `pnpm typecheck`             | Biome lint + format check / TypeScript                                                                                                 |
| `pnpm lint:fix`                            | Apply Biome's safe fixes and formatting                                                                                                |
| `pnpm cards:check`                         | Validate the card database, point budget, starter decks, image status                                                                  |
| `pnpm cards:patch patch.json`              | Apply `{ "card-id": { "field": value } }` changes to the card files                                                                    |
| `pnpm cards:prompts`                       | Write `content/PROMPTS.md` + `prompts.csv` for missing images (`--all` for every image)                                                |
| `pnpm cards:images`                        | Generate the next 5 missing images with `imagegen` (`--limit N`, `--only id,id`, `--model`, `--provider mflux` for local, `--dry-run`) |
| `pnpm sfx:import <packs>`                  | Rebuild `public/sfx/` from the unzipped Kenney audio packs (sources in `scripts/sfx-sources.ts`)                                       |
| `pnpm sfx:synth`                           | Re-render the synthesized sounds (the Wheel of the Year turning; recipes in `scripts/sfx-synth/`)                                      |
| `pnpm sim`                                 | AI-vs-AI balance report → `reports/` (`--mode decks\|arena\|ladder`, `--games N`, `--set rule=value`)                                  |
| `pnpm tsx scripts/build-decks.ts --tune`   | Rebuild the starter decks, choosing the most balanced build by simulation                                                              |
| `pnpm smoke`                               | After `pnpm build`: drives the real UI in your installed Chrome (headless) and saves screenshots                                       |

## Project layout

Files are kept small (a test fails if any source file passes 160 lines), so each folder is split by responsibility.

```
content/cards/<element>/<id>.json   one JSON file per card; tokens in content/tokens/  (see content/README.md)
content/*.json                      heroes, elements + Reactions, rules, starter decks, battlefields, art style
public/art/                         card / hero / token images go here
public/sfx/                         sound effects (Kenney CC0, see CREDITS.md)
docs/RULES.md, docs/BALANCE.md      rules, balance method and simulation results

src/engine/         rules engine (pure TypeScript, deterministic, no DOM)
  index.ts          public API: newGame, applyAction, viewFor, queries
  actions/          one file per player action (playUnit, castSpell, fuse, infuse, attack, …)
  effects/          effect resolution: one handler per effect `do` (unit and player effects)
  targeting.ts, primitives.ts, unitOps.ts, weapons.ts   targets, damage/heal/draw, unit moves, weapons
  resolution.ts, turn.ts, setup.ts, view.ts             cleanup + glyphs, turn structure, setup, hidden info
  errors.ts         rule-error codes (`fail('notEnoughMana')`); the UI translates them
  queries/          read-only helpers (refs, costs, targets, rounds) used by the AI and UI
  types/            game state, actions, events
src/content/        schema/ (zod), raw.ts (loads content/), parse.ts + db.ts, rules-text generator, image prompts
src/ai/             index (chooseAction), greedy / beam players, evaluate + valuation, candidates/, deck builder,
                    draft; every tuning number in weights.ts
src/balance/        point budget: budget, effectValue, controlValue, score; every weight in weights.ts
src/sim/            AI-vs-AI runner, simulator (args, modes, stats, report), matchup win rates
src/modes/          Arena run logic
src/ui/
  store/            zustand slices (navigation, settings, battle, draft, presentation, arena) + AI turn loop;
                    history/ turns engine events into history entries and spotlights
  battle/           battle screen components, controller hook, action "drafts"
    timeline/       battle history: one lane per turn, hover a move for its cards + effects
    stage/          table spotlights: played cards, turn-change splash
    board/          battlefields: painting, ambient effects (effects/, sprites/), random scheduler
  screens/          menu, quick, arena, library, settings, howto (one folder each)
  components/       card/, unit/, hero/ and shared game visuals
  kit/              Button, Panel, Chip, Segmented, Page, Overlay, Toast, layout helpers
  styles/           the only place for raw design values: global.css (theme, z-index scale), elements.css,
                    motion.css (keyframes, easings), palette/*.css (named colors), palette.ts (colors TS needs)
  motion.ts, units.ts   named UI timings and easing curves; percent / degree / millisecond helpers
src/audio/          sound cues, Web Audio playback, event → sound mapping, interface sounds
src/i18n/           UI + rules text in English, Russian and Polish
scripts/            cards-check, cards-prompts, patch-cards, sim, build-decks, smoke/ (browser test), lib/ (CLI helpers)
src/repo/           guard tests: file size, design tokens, i18n placeholders
```

## Code quality

The code rules for people and agents are in [CLAUDE.md](CLAUDE.md): descriptive names (no `a`, `c`, `i`),
no magic numbers (named constants, `db.rules`, weight tables), design tokens instead of raw colors,
small functions and files. Biome (`biome.json`), strict TypeScript (`tsconfig.json`) and the guard tests in
`src/repo/` enforce them; run `pnpm check` before you call a change done. In Claude Code, the project hooks in
`.claude/settings.json` lint every edited file and run lint + typecheck before Claude finishes. The review
that introduced these rules, with the bugs it found, is in [docs/CODE_REVIEW.md](docs/CODE_REVIEW.md).

## Playing

- **Your turn:** click a card in your hand to see what you can do with it: Play / Cast / Overcharge / Fuse / Infuse / Set Glyph. After you cast a spell, the Fusion Altar on the left lights up and shows which spells in your hand complete a Reaction. You can also drag a card onto the table.
- **Attacking:** drag a glowing unit (or your hero, while it holds a weapon) onto its target, or click it, then the target. A Hero Power that needs a target drags the same way. Releasing a drag anywhere else cancels it.
- **Controls:** right-click or **Esc** cancels, **E** ends the turn, keys **1–9** select hand cards, **− / +** resize the board's cards.
- **Sizes:** the two toggles at the bottom of the battle sidebar set the board card size and the hero size (portrait, weapon and Hero Power); both are also in Settings.
- **Library:** browse all cards, filter by missing art, and copy any image prompt.
