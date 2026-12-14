# Spellfuse — Balance method and results

Balance works at two levels:

1. **Paper budget.** Every card is scored in points, and a test fails any card that is off-budget. This is fast and catches typos and obvious mistakes.
2. **Simulation.** Thousands of AI-vs-AI games measure what actually wins. This is what the final numbers come from.

## 1. Point budget (`src/balance/`)

1 mana ≈ 2 points.

**Card budget**

- `cost 0 → 1`; `cost 1–6 → 2·cost + 1`; `cost 7+ → 2·cost`.
- Rarity allowance on top: Common +0, Rare +0.5, Epic +1, Legendary +2.

**Unit score**

- Attack + Health.
- Keywords:
  - Guardian 1
  - Swift 0.35·ATK + 0.25
  - Ranged 1
  - Barrier 0.5·ATK + 1
  - Lifebond 0.5·ATK
  - Elusive 1
  - Cocoon 1.2 (a 1/1 Web Spiderling later; on paper 0.8 × 3, halved after simulation)
  - Web 0.4 (with any Attack)
- Attunement 2 per point.

**Weapon score**

- 0.6 × Attack × Durability: each swing is worth a little less than its Attack, because units hit back.
- Lifebond +0.25 × Attack × Durability; Ranged +1.

**Effect values**

- Targeted damage 1.5 per point. Face damage 0.8 per point.
- Area damage: 1.5 × 3 expected enemy units.
- Heal 0.5, Armor 0.7, Draw 3.
- Freeze 1.5, Hush 2, Bounce 2.5, Destroy 8 (×0.6 when restricted), Transform 7.5.
- Summon = the token's stats. Equip = the weapon's score. Buff your weapon 1.2 per point.
- Conditional effects ×0.6.

**Trigger weights:** Arrive ×1, Farewell ×0.8, Dawn / Dusk / Spellsong ×1.5.

**Spell modifiers:** Echo +1.5. Overcharge = best of the two modes (lock costs 1.6 per crystal) + 0.5.

`pnpm test` and `pnpm cards:check` fail any card more than **±1.5** points off its budget. Exceptions carry a
`"balance": { "note": "…" }` explaining why. Simulation showed these cards play differently than their paper value:

- Dandelion Sprite, Windchime Glyph and Wispherd Hare: wide boards fold to area damage, so they sit above budget.
- Awaken the Grove, Grandmother Brook and Hillshoulder Badger: big swings and big Guardians, so they sit below budget.
- 15 Silk cards sit above budget: in simulation Silk played far below its paper value (1/1 Spiderlings rarely trade up, frozen-only effects often have no target), so its cards were tuned up until Silk-main arena decks reached ~45%.

## 2. Simulation (`pnpm sim`)

`pnpm sim` (`scripts/sim.ts` over `src/sim/`) plays complete games with the real engine and AI (Normal vs Normal unless stated otherwise):

| Mode            | What it plays                                                                           | Use                                                |
| --------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `--mode decks`  | Round robin of the 7 starter decks                                                      | Quick Match balance, matchup table                 |
| `--mode arena`  | Random AI-drafted decks for every element pair; each main element meets every other one | Card and element balance across the whole pool     |
| `--mode ladder` | Hard vs Normal, Normal vs Easy                                                          | Checks that the AI difficulty steps feel different |

Any rule can be overridden for an experiment, e.g. `pnpm sim --set fusionDiscount=0` or `--set secondHand=5`.

**What the reports contain.** Each run writes `reports/balance-<mode>-<time>.md`:

- target checks
- deck win rates
- the matchup grid
- Reaction usage
- **deck-adjusted card impact**: a card's win rate when played, minus the win rate of the deck it was played from. This removes the "good cards in good decks" bias.

**Starter decks.** They are built by `scripts/build-decks.ts --tune`:

1. Build several jittered versions of each deck with the deck builder.
2. Simulate each version against the other starter decks.
3. Keep the version whose win rate is closest to 50%.

## 3. What the simulations changed

The first full simulation was badly lopsided, so the cards were tuned in passes:

| Problem found                              | Evidence                                                                                                   | Fix                                                                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Fire too strong, Air very weak             | Arena element pairs 17–77%; every Fire card +10…+19 impact, every Air card −16…−22                         | Fire top-end trimmed (Kiln Elder, Foxfire Duelist, Ember Bolt, area damage); Air units +1 stat; Wisp 1/1 → 1/2                  |
| Area damage undervalued on paper           | AoE cards (Sunburst Kettle, Ember Rain, Comet Shower) all +12…+16                                          | Budget now assumes 3 enemy units; those cards made smaller or pricier                                                           |
| Earth stalled games                        | Earth mirror lasted **33 turns**: armor hero power + armor spells + big walls                              | Hero power changed to Nurture; armor values cut; cheap walls traded Health for Attack; mirror now ~17 turns                     |
| First player advantage (60% in arena mode) | Variants tested: no first draw (45% / 40%), 5-card second hand (50% / 44%), +2-mana bonus card (no effect) | Second player gets **Lucky Acorn** (+1 mana, draw a card)                                                                       |
| Starter deck "Kiln & Clay" at 29%          | Greedy builder chose too much slow area damage                                                             | Simulation-tuned deck selection                                                                                                 |
| Big legendaries                            | Grandmother Brook +28, Old Whistlewind +19 impact                                                          | Bodies reduced                                                                                                                  |
| Hard AI not much better than Normal        | 62.5%                                                                                                      | Hard now looks 2 plies ahead (simulates your counter-attack) → 61–65%                                                           |
| Nature weapons weak (first pass)           | A weapon-heavy Nature deck won 35%; the tuner picked decks with only 4 weapons                             | Swing value 0.75 → 0.6 on paper; Rapier 3→2 mana, Longbow 4→3, Rosethorn 6→5, Rosehip Smith 4→3                                 |
| Nature arena drafts at 38–42%              | Every Nature card −8…−15 impact; the 1/2 Thorn Switch power was rarely worth 2 mana                        | Thornbud equips a 2/2; Briar Dagger 2/3, Bramble Squire 2/3, Rosehip Smith 3/4, Sentinel 4/6, Bark and Bramble 6 Armor → 42–48% |

### Silk (December 2026)

Adding a sixth main element exposed a sampling bug: arena mode paired main elements with a fixed offset of 3,
so with 6 elements each one only ever met a single opponent (Silk only fought Earth). The opponent's offset now
cycles through every other element. The numbers below come from the fixed sampler (3 × 8000 arena games).

| Step                                                 | Silk as main               | Silk as secondary                                                                                        |
| ---------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| First draft (paper budget)                           | 12–30% (one opponent only) | —                                                                                                        |
| Stats +1/+1 on most units, cheaper Spiderling spells | 33–45%                     | 41–66%                                                                                                   |
| Weak support cards buffed, Old Crossback 4/7 → 3/6   | **41–49% (≈45%)**          | **42–68%** (Earth/Silk 64–68%, Nature/Silk 62–65%, Fire/Silk 60–62%, Water/Silk 51–55%, Air/Silk 42–45%) |

Silk & Frost (the Silk starter deck) wins **52.2%** of the starter-deck round robin. Silk as a secondary is on the
strong side for mains that are already strong (Earth, Nature); the first cards to look at are Doorway Web,
Snare Net, Rimed Threads and Mistloom Weaver, which do best in other mages' decks. A cheaper (1-mana) hero
power was tried and only moved Silk-main decks by ~1.5%, so it was not kept.

## 4. Current results

From `reports/balance-*.md` (400 games per pairing; 4000 arena games):

| Metric                        | Target | Starter decks | Arena drafts |
| ----------------------------- | ------ | ------------- | ------------ |
| First player win rate         | 47–53% | 56.4%         | 52.3%        |
| Turns per player              | 8–12   | 10.5          | 10.4         |
| Games with a fusion           | ≥ 60%  | 96%           | 96%          |
| Infusions per game            | ≥ 0.5  | 1.7           | 2.4          |
| Deck / element-pair win rates | 45–55% | 44.6–57.5%    | 42.1–59.3%   |
| Illegal AI actions            | 0      | 0             | 0            |

AI ladder: **Hard beats Normal ~61–65%**, **Normal beats Easy ~80%**.

**Known spread.**

- Starter decks form a rock-paper-scissors: Kettle Brew (spell control) beats the Guardian decks about 70–76%, but loses to Dust Devils (wide boards).
- The cards with the highest deck-adjusted impact are expensive finishers (Old Whistlewind, Professor Whiskerton, Tidal Wave). They are the first to look at if you want another pass.
- Thornwood Vanguard (the Nature starter deck) wins 50.9%. Nature arena drafts win 42–48% (Nature/Fire lowest), against 45–59% for the other pairs.
- Games with Thornwood Vanguard favor the first player more (~59% vs ~55% without it): a 2/2 weapon on turn 2 is a tempo swing. A 1/3 Thorn Switch didn't fix it and made Nature too weak (arena 40–47%).
- Win rates from a few hundred games carry about ±3% noise.

## 5. Tuning loop

```bash
pnpm sim --mode arena --games 4000     # card + element balance
# edit numbers in content/cards/<element>/<id>.json (or pnpm cards:patch patch.json)
pnpm cards:check                        # paper budget still OK?
pnpm tsx scripts/build-decks.ts --tune  # re-balance the starter decks
pnpm sim --games 400                    # starter deck round robin
pnpm test
```
