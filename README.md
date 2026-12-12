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
| `pnpm cards:prompts`                       | Write `content/PROMPTS.md` + `prompts.csv` for missing images (`--all` for every image)               |
| `pnpm sim`                                 | AI-vs-AI balance report → `reports/` (`--mode decks\|arena\|ladder`, `--games N`, `--set rule=value`) |
| `pnpm tsx scripts/build-decks.ts --tune`   | Rebuild the starter decks, choosing the most balanced build by simulation                             |
| `pnpm smoke`                               | After `pnpm build`: drives the real UI in your installed Chrome (headless) and saves screenshots      |

## Project layout

```
content/          the card database (JSON) + art style + generated prompts — see content/README.md
public/art/       card / hero / token images go here
docs/RULES.md     full rules
docs/BALANCE.md   balance method, simulation results and what changed
src/engine/       pure TypeScript rules engine (deterministic, seeded RNG, no DOM)
src/content/      schema (zod), loader, rules-text generator, image prompts
src/ai/           evaluation, Easy/Normal/Hard players, deck builder, draft AI, Web Worker
src/balance/      point-budget scorer
src/modes/        Arena run logic
src/ui/           React screens, components, store (zustand), styles
src/i18n/         English UI + rules text (translation-ready)
scripts/          card checks, prompt export, simulator, deck tuner, browser smoke test
```

## Playing

- **Your turn:** click a card in your hand to see what you can do with it: Play / Cast / Overcharge / Fuse… / Infuse / Set Glyph. You can also drag a card onto the table.
- **Attacking:** click a glowing unit, then its target.
- **Controls:** right-click or **Esc** cancels, **E** ends the turn, keys **1–9** select hand cards.
- **Library:** browse all cards, filter by missing art, and copy any image prompt.
