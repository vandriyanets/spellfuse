# Spellfuse card database

Everything about the cards lives in this folder as plain JSON. The game reads it at startup and
validates it (including that each file is named after its card id and sits in its element's folder), so a typo shows up as a clear error message instead of a broken game.

```
content/
  cards/<element>/<id>.json       120 collectible cards, one file each (24 per element)
  tokens/<id>.json                 cards created by effects (Wisp, Spark, Lucky Acorn, …)
  heroes.json                      the 4 mages and their hero powers
  elements.json                    element colors, infusion traits, fusion Reactions
  rules.json                       game constants (health, mana, hand size, fusion discount, …)
  decks.json                       the 6 starter decks for Quick Match
  art-style.json                   shared image-prompt style (prefix / suffix / element accents)
  PROMPTS.md, prompts.csv          generated: one ready-to-paste prompt per image
public/art/cards|heroes|tokens/    the images (you add these)
```

## Adding the card images

1. Run `pnpm cards:prompts`. It writes `content/PROMPTS.md` and `content/prompts.csv` with one prompt per missing image, plus the exact file name to save it as. The prompt is shared style + card subject + element accent.
2. Generate each image (square, 1024×1024) and save it to the path shown, e.g. `public/art/cards/fire-ember-newt.png`.
3. Reload the game. Any card without an image shows a styled text placeholder, so you can add images one at a time.
4. Saved as `.webp` or `.jpg`? Run `pnpm cards:check --fix` and the JSON paths are updated.
5. `pnpm cards:check` tells you how many images are present. The in-game **Card Library** has a "Missing art only" filter and a **Copy** button for every prompt.

To change the look of every card at once, edit `art-style.json` and run `pnpm cards:prompts --all`.

## A card record

```json
{
  "id": "fire-kettle-boil",
  "name": "Kettle Boil",
  "element": "fire",
  "type": "spell",
  "rarity": "common",
  "cost": 2,
  "effects": [{ "do": "damage", "amount": 3, "target": "enemy-unit" }],
  "overcharge": { "lock": 2, "effects": [{ "do": "damage", "amount": 5, "target": "enemy-unit" }] },
  "flavor": "A watched pot never boils. An angry one does.",
  "art": {
    "image": "art/cards/fire-kettle-boil.png",
    "prompt": "A round copper kettle on a stove whistling furiously, puffs of bright steam…"
  }
}
```

The **rules text is generated from `effects`**, so what a card says always matches what it does.
For special wording, add `"textOverride": "…"`.

| Field          | Values                                                                               |
| -------------- | ------------------------------------------------------------------------------------ |
| `type`         | `unit` (needs `attack`, `health`), `spell`, `glyph` (needs `"glyph": { "when": … }`) |
| `keywords`     | `guardian`, `swift`, `ranged`, `barrier`, `lifebond`, `elusive` (units)              |
| `attunement`   | number: spell damage/heal bonus while on the board                                   |
| `echo`         | `true`: a pricier copy returns to hand after casting                                 |
| `overcharge`   | `{ "lock": N, "effects": [...] }`: stronger mode that locks N crystals next turn     |
| `glyph.when`   | `enemy-unit-played`, `enemy-attacks`, `enemy-spell`, `friendly-unit-faints`          |
| `balance.note` | why a card is allowed outside the point budget                                       |

**Effects** look like `{ "on"?, "do", "amount"?, "target"?, "count"?, "token"?, "attack"?, "health"?, "keyword"?, "duration"?, "filter"?, "if"? }`.

- **`on`**: unit triggers only. One of `arrive`, `farewell`, `dawn`, `dusk`, `spellsong`.
- **`do`**: one of:
  - `damage`, `heal`, `armor`, `draw`
  - `summon` (with `token`), `buff`, `giveKeyword`
  - `freeze`, `hush`, `bounce`, `destroy`, `transform` (with `token`)
  - `addToHand` (with `token`, or `"trigger-card"`)
  - `costModify`, `counter`, `gainMana`
- **`target`**, chosen by the player (a card has at most one chosen target, shared by all its effects):
  - `any-character`, `enemy-character`, `enemy-unit`, `friendly-unit`, `any-unit`, `friendly-character`
- **`target`**, picked automatically:
  - `self`, `enemy-hero`, `friendly-hero`
  - `all-enemy-units`, `all-friendly-units`, `all-other-friendly-units`, `all-units`, `all-enemy-characters`, `all-friendly-characters`
  - `random-enemy-unit` (with `count`), `random-enemy-character`, `random-other-enemy-unit`
  - `neighbours` (of the chosen target), `trigger-unit` (the unit that set off a glyph)
- **`duration`**: for `buff` only. `permanent` (default), `turn`, or `until-your-next-turn`.
- **`filter`**: `{ "maxCost": n }` or `{ "maxAttack": n }`.
- **`if`**: `{ "spellsThisTurn": 1 }` means "if you've cast another spell this turn".

## Changing many cards at once

`pnpm cards:patch patch.json` applies `{ "card-id": { "field": value } }` to the card files (`null` removes a field).

## Checking your changes

```bash
pnpm cards:check     # schema, references, point budget, starter decks, art status
pnpm test            # rules + content tests
pnpm sim --mode arena --games 2000   # how the change plays (see docs/BALANCE.md)
```

## Translations

Card names and flavor in these files are the English source. To translate them, add
`content/locales/<lang>.json` keyed by card id (`{ "fire-ember-newt": { "name": "…", "flavor": "…" } }`).
Rules text and the interface are translated through `src/i18n/locales/<lang>/`.
