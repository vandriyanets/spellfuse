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
- Attunement 2 per point.

**Effect values**

- Targeted damage 1.5 per point. Face damage 0.8 per point.
- Area damage: 1.5 × 3 expected enemy units.
- Heal 0.5, Armor 0.7, Draw 3.
- Freeze 1.5, Hush 2, Bounce 2.5, Destroy 8 (×0.6 when restricted), Transform 7.5.
- Summon = the token's stats.
- Conditional effects ×0.6.

**Trigger weights:** Arrive ×1, Farewell ×0.8, Dawn / Dusk / Spellsong ×1.5.

**Spell modifiers:** Echo +1.5. Overcharge = best of the two modes (lock costs 1.6 per crystal) + 0.5.

`pnpm test` and `pnpm cards:check` fail any card more than **±1.5** points off its budget. Exceptions carry a
`"balance": { "note": "…" }` explaining why. Simulation showed these cards play differently than their paper value:

- Dandelion Sprite, Windchime Glyph and Wispherd Hare: wide boards fold to area damage, so they sit above budget.
- Awaken the Grove, Grandmother Brook and Hillshoulder Badger: big swings and big Guardians, so they sit below budget.

## 2. Simulation (`pnpm sim`)

`pnpm sim` (`scripts/sim.ts` over `src/sim/`) plays complete games with the real engine and AI (Normal vs Normal unless stated otherwise):

| Mode            | What it plays                                | Use                                                |
| --------------- | -------------------------------------------- | -------------------------------------------------- |
| `--mode decks`  | Round robin of the 6 starter decks           | Quick Match balance, matchup table                 |
| `--mode arena`  | Random AI-drafted decks for 12 element pairs | Card and element balance across the whole pool     |
| `--mode ladder` | Hard vs Normal, Normal vs Easy               | Checks that the AI difficulty steps feel different |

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

| Problem found                              | Evidence                                                                                                   | Fix                                                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Fire too strong, Air very weak             | Arena element pairs 17–77%; every Fire card +10…+19 impact, every Air card −16…−22                         | Fire top-end trimmed (Kiln Elder, Foxfire Duelist, Ember Bolt, area damage); Air units +1 stat; Wisp 1/1 → 1/2 |
| Area damage undervalued on paper           | AoE cards (Sunburst Kettle, Ember Rain, Comet Shower) all +12…+16                                          | Budget now assumes 3 enemy units; those cards made smaller or pricier                                          |
| Earth stalled games                        | Earth mirror lasted **33 turns**: armor hero power + armor spells + big walls                              | Hero power changed to Nurture; armor values cut; cheap walls traded Health for Attack; mirror now ~17 turns    |
| First player advantage (60% in arena mode) | Variants tested: no first draw (45% / 40%), 5-card second hand (50% / 44%), +2-mana bonus card (no effect) | Second player gets **Lucky Acorn** (+1 mana, draw a card)                                                      |
| Starter deck "Kiln & Clay" at 29%          | Greedy builder chose too much slow area damage                                                             | Simulation-tuned deck selection                                                                                |
| Big legendaries                            | Grandmother Brook +28, Old Whistlewind +19 impact                                                          | Bodies reduced                                                                                                 |
| Hard AI not much better than Normal        | 62.5%                                                                                                      | Hard now looks 2 plies ahead (simulates your counter-attack) → 61–65%                                          |

## 4. Current results

From `reports/balance-*.md` (400 games per pairing; 4000 arena games):

| Metric                        | Target | Starter decks | Arena drafts |
| ----------------------------- | ------ | ------------- | ------------ |
| First player win rate         | 47–53% | 53.8%         | 53.1%        |
| Turns per player              | 8–12   | 11.1          | 11.3         |
| Games with a fusion           | ≥ 60%  | 96%           | 97%          |
| Infusions per game            | ≥ 0.5  | 2.4           | 2.6          |
| Deck / element-pair win rates | 45–55% | 45–58%        | 40–62%       |
| Illegal AI actions            | 0      | 0             | 0            |

AI ladder: **Hard beats Normal ~61–65%**, **Normal beats Easy ~80%**.

**Known spread.**

- Starter decks form a rock-paper-scissors: Kettle Brew (spell control) beats the Guardian decks about 70–76%, but loses to Dust Devils (wide boards).
- The cards with the highest deck-adjusted impact are expensive finishers (Old Whistlewind, Professor Whiskerton, Tidal Wave). They are the first to look at if you want another pass.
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
