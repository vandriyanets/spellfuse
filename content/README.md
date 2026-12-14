# Spellfuse card database

Everything about the cards lives in this folder as plain JSON. The game reads it at startup and
validates it (including that each file is named after its card id and sits in its element's folder), so a typo shows up as a clear error message instead of a broken game.

```
content/
  cards/<element>/<id>.json       156 collectible cards, one file each (24 per element; 12 for Nature)
  tokens/<id>.json                 cards created by effects (Wisp, Spark, Lucky Acorn, …)
  heroes.json                      the 6 mages and their hero powers (`wieldsWeapons` lets one equip weapons;
                                   `power.art` is the emblem on the hero power button)
  boards.json                      battlefields: painting, palette and ambient life (see below)
  menu.json                        title screens: 16:9 paintings with the heroes; the menu cycles through them, cross-fading
  elements.json                    element colors, infusion traits, fusion Reactions
  rules.json                       game constants (health, mana, hand size, fusion discount, …)
  decks.json                       the 7 starter decks for Quick Match
  art-style.json                   shared image-prompt style (prefix / suffix / element accents; `elementStyles`
                                   gives an element its own mood, e.g. darker misty Silk; boards and title
                                   scenes opt in with `"style": "silk"`)
  PROMPTS.md, prompts.csv          generated: one ready-to-paste prompt per image
public/art/cards|heroes|tokens|powers|boards|menu/   the images (you add these)
```

## Adding the card images

1. Run `pnpm cards:prompts`. It writes `content/PROMPTS.md` and `content/prompts.csv` with one prompt per missing image, plus the exact file name to save it as. The prompt is shared style + card subject + element accent.
2. Generate each image (square, 1024×1024) and save it to the path shown, e.g. `public/art/cards/fire-ember-newt.png`.
3. Reload the game. Any card without an image shows a styled text placeholder, so you can add images one at a time.
4. Saved as `.webp` or `.jpg`? Run `pnpm cards:check --fix` and the JSON paths are updated.
5. `pnpm cards:check` tells you how many images are present. The in-game **Card Library** has a "Missing art only" filter and a **Copy** button for every prompt.

To change the look of every card at once, edit `art-style.json` and run `pnpm cards:prompts --all`.

To generate the images instead of making them by hand, install the `imagegen` CLI (`~/projects/image-gen/README.md`) and run `pnpm cards:images`. It generates the next 5 missing images, in the same order as `prompts.csv`, so you can review each batch before the next. Use `--limit N` for a bigger batch and `--only id1,id2` to regenerate ones you don't like. `--provider mflux --model z-image-turbo` runs on this Mac for free (imagegen's own default may be a paid API); the Silk art was made that way. The model returns JPEG, so run `pnpm cards:check --fix` afterwards to update the JSON paths.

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
  "overcharge": {
    "lock": 2,
    "effects": [{ "do": "damage", "amount": 5, "target": "enemy-unit" }]
  },
  "flavor": "A watched pot never boils. An angry one does.",
  "art": {
    "image": "art/cards/fire-kettle-boil.png",
    "prompt": "A round copper kettle on a stove whistling furiously, puffs of bright steam…"
  }
}
```

The **rules text is generated from `effects`**, so what a card says always matches what it does.
For special wording, add `"textOverride": "…"`.

| Field          | Values                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `type`         | `unit` (needs `attack`, `health`), `spell`, `glyph` (needs `"glyph": { "when": … }`), `weapon` (needs `attack`, `durability`) |
| `keywords`     | `guardian`, `swift`, `ranged`, `barrier`, `lifebond`, `elusive` (units); weapons only `lifebond`, `ranged`                    |
| `attunement`   | number: spell damage/heal bonus while on the board                                                                            |
| `echo`         | `true`: a pricier copy returns to hand after casting                                                                          |
| `overcharge`   | `{ "lock": N, "effects": [...] }`: stronger mode that locks N crystals next turn                                              |
| `glyph.when`   | `enemy-unit-played`, `enemy-attacks`, `enemy-spell`, `friendly-unit-faints`                                                   |
| `durability`   | weapons: swings before the weapon breaks                                                                                      |
| `balance.note` | why a card is allowed outside the point budget                                                                                |

**Effects** look like `{ "on"?, "do", "amount"?, "target"?, "count"?, "token"?, "attack"?, "health"?, "durability"?, "keyword"?, "duration"?, "filter"?, "if"? }`.

A weapon's effects have no `on`: they happen when it is equipped (rules text "Equip: …").

- **`on`**: unit triggers only. One of `arrive`, `farewell`, `dawn`, `dusk`, `spellsong`.
- **`do`**: one of:
  - `damage`, `heal`, `armor`, `draw`
  - `summon` (with `token`), `buff`, `giveKeyword`
  - `freeze`, `hush`, `bounce`, `destroy`, `transform` (with `token`)
  - `addToHand` (with `token`, or `"trigger-card"`)
  - `costModify`, `counter`, `gainMana`
  - `equip` (with a weapon `token`; only for a mage who wields weapons), `buffWeapon` (`attack`, `durability`)
- **`target`**, chosen by the player (a card has at most one chosen target, shared by all its effects):
  - `any-character`, `enemy-character`, `enemy-unit`, `friendly-unit`, `any-unit`, `friendly-character`
- **`target`**, picked automatically:
  - `self`, `enemy-hero`, `friendly-hero`
  - `all-enemy-units`, `all-friendly-units`, `all-other-friendly-units`, `all-units`, `all-enemy-characters`, `all-friendly-characters`
  - `random-enemy-unit` (with `count`), `random-enemy-character`, `random-other-enemy-unit`
  - `neighbours` (of the chosen target), `trigger-unit` (the unit that set off a glyph)
- **`duration`**: for `buff` only. `permanent` (default), `turn`, or `until-your-next-turn`.
- **`filter`**: `{ "maxCost": n }` or `{ "maxAttack": n }`.
- **`if`**: `{ "spellsThisTurn": 1 }` means "if you've cast another spell this turn"; `{ "hasWeapon": true }` means "if you have a weapon".

## Battlefields

Every battle is played on a random battlefield from `boards.json` (never the same one twice in a row).
Open the game with `?board=dungeon` to force one.

```json
{
  "id": "board-dungeon",
  "name": "Mossy Undercroft",
  "art": {
    "image": "art/boards/board-dungeon.jpg",
    "prompt": "An old stone dungeon floor seen from above, …"
  },
  "palette": { "table": "#2e2c2a", "dim": 0.35, "line": "rgb(220 230 255 / 0.3)", "light": "#ffb055" },
  "ambient": [
    { "effect": "flyer", "sprite": "bat", "every": [6, 24], "burst": 0.35, "on": ["impact"] },
    {
      "effect": "dangler",
      "sprite": "spider",
      "every": [9, 32],
      "area": { "x": [0.05, 0.95], "y": [0.15, 0.4] }
    },
    { "effect": "particles", "sprite": "mote", "count": 6 }
  ]
}
```

- **`art`** (optional): a 4:3 painting, generated like the cards (`pnpm cards:images --only board-dungeon`).
  Without it the table keeps its plain wood.
- **`palette`**: `table` (color under the painting), `dim` (0–1, darkening so cards stay readable),
  `line` (the dashed line between the boards), `light` (color of `glow` lights).
- **`ambient`**: what lives on the field.
  - Event effects appear after a **random** pause between `every[0]` and `every[1]` seconds (mostly short,
    now and then long), never on a timer. `burst` is the chance a second one follows right after.
    `flyer` (crosses the table), `dangler` (drops on a thread and climbs back), `drip`, `ripple`,
    `leaper` (jumps out of the water), `streak` (shooting star), `scurry` (runs, stops, runs on).
  - Steady effects run all battle and need `count`: `particles` (each one drifts on its own path and
    pace) and `glow` (lights that flicker unevenly).
  - `sprite`: `bat`, `spider`, `butterfly`, `moth`, `dragonfly`, `fish`, `mouse`, `leaf`, `ember`,
    `firefly`, `mote`, `seed`, `smoke`. `area` limits where (fractions of the table), `scale` and `color`
    adjust the look.
  - `on`: game moments that set it off at once: `impact` (a big hit), `turn`, `win`.

Adding a new kind of effect or creature: write the component in `src/ui/battle/board/effects/` or
`sprites/`, add its id to `AMBIENT_EFFECTS` / `SPRITES` in `src/content/schema/board.ts`, and register
it in `effects/registry.ts` or `sprites/index.tsx` (TypeScript flags a missing one).
With Reduce motion on, only the painting shows.

## Title screens

`menu.json` lists the main menu's paintings. The menu opens on the one shown last and, while it stays
open, cross-fades to the next one in order every 40 seconds (never on a screen change). `heroes` names
who is in the picture (a test checks every hero appears somewhere), and `focus` (`left`, `right`,
`bottom`, `sides`) says where they stand, so the menu panel glides to the other side.
Generate one with `pnpm cards:images --only menu-campfire` (16:9).

## Changing many cards at once

`pnpm cards:patch patch.json` applies `{ "card-id": { "field": value } }` to the card files (`null` removes a field).

## Checking your changes

```bash
pnpm cards:check     # schema, references, point budget, starter decks, art status
pnpm test            # rules + content tests
pnpm sim --mode arena --games 2000   # how the change plays (see docs/BALANCE.md)
```

## Translations

The game ships in English, Russian (`ru`) and Polish (`pl`). Card names and flavor in these files are the
English source; `content/locales/<lang>.json` translates them, keyed by id:

- cards and tokens: `{ "fire-ember-newt": { "name": "…", "flavor": "…" } }`
- heroes: also `"title"` and `"power"` (the hero power's name)
- Reactions (`"blaze"`) take a `"name"`; starter decks (`"wildfire-run"`) a `"name"` and `"description"`;
  battlefields (`"board-dungeon"`) a `"name"`

Rules text and the interface are translated through `src/i18n/locales/<lang>/`. Languages with grammatical
cases can give a target an accusative form (`"enemy-unit_acc"`), used by freeze, hush, bounce, destroy and
transform. `src/i18n/locales.test.ts` fails if any key, plural form or content name is missing.
