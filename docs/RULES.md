# Spellfuse — Rules

Turn-based elemental card battles in Hollowmere, a vale of woodland-folk mages. Every number below
lives in `content/rules.json` or `content/elements.json`, so it can be tuned without touching code.

## The match

- You and the AI each play a **mage**. A mage has a **main element**, which sets the hero power, and a **secondary element**.
- A deck has **30 cards** drawn from the main element, the secondary element and **Arcane** (neutral).
  - **Nature** is the main element of one mage only, Bramwell Briarback. No deck can take Nature as its secondary, so Nature cards (and weapons) are his alone.
  - **Silk** is the main element of Moira Moonspinner, and any other mage can take it as their secondary.
  - At most 2 copies of a card; Legendaries are limited to 1.
  - Arena drafts have no copy limit except for Legendaries.
- Each mage starts with **30 Health**. Armor absorbs damage before Health does.
- A coin flip decides who goes first.
  - The first player starts with **3 cards**.
  - The second player starts with **4 cards + Lucky Acorn** (0 mana: gain 1 Mana this turn and draw a card).
- Each player may **mulligan** once: replace any of the opening cards.

## A turn

1. Gain a mana crystal (maximum 10) and refill. Crystals locked by Overcharge stay empty this turn.
2. Draw a card.
   - With an empty deck, take Fatigue damage instead: 1, then 2, then 3…
   - With a full hand (10 cards), the drawn card burns.
3. **Dawn** effects trigger.
4. Do any of these, in any order:
   - play units (at most 6 on your side)
   - cast spells
   - **Fuse** (once per turn)
   - **Infuse**
   - set **Glyphs** (at most 3)
   - use your **hero power** (2 mana, once per turn)
   - **equip** a weapon (Bramwell only)
   - attack once with each ready unit, and once with your hero if they hold a weapon
5. End the turn.
   - **Dusk** effects trigger.
   - **Echo** copies vanish.
   - Your units that were frozen before this turn thaw.

## Combat

- **Units:** a unit can attack the turn after it is played, unless it has **Swift**.
- **Targets:** the attacker chooses an enemy unit or the enemy hero. While the enemy has a **Guardian**, attacks must target a Guardian. **Ranged** units ignore this.
- **Damage:** both units deal their damage at the same time.
- **Heroes** attack only with a weapon (see below).
- **Fainting:** units at 0 Health faint all at once, after the current effect.
  - Then their **Farewell** effects resolve: the active player's units first, left to right.
- **Winning:** a mage at 0 Health loses. If both mages fall at once, the game is a draw. Turn 50 is a draw.

## Spell Fusion

Once per turn, choose two spells from your hand and cast them as one.

- **Cost** = cost A + cost B − 1. Spells that cost 0 can't be fused.
- **Order:** A resolves, then B, then the **Reaction** of the two elements.
- **Spellsong:** a fusion counts as two spells.
- **Attunement** boosts A and B, but not the Reaction.
- **Overcharge and Echo:** each half can be Overcharged. Each Echo half returns a copy.
- **Counters:** a counter-Glyph cancels the whole fusion.
- **Arcane is a wildcard:** Arcane + Fire = Fire + Fire. **Arcane + Arcane = Prism**: choose any Reaction.

| Elements        | Reaction         | Effect                                                        |
| --------------- | ---------------- | ------------------------------------------------------------- |
| Fire + Fire     | Blaze            | Deal 3 damage to the enemy hero                               |
| Water + Water   | Tide             | Draw a card                                                   |
| Earth + Earth   | Grove            | Summon a 0/4 Guardian Mossback Stump                          |
| Air + Air       | Whirl            | Return an enemy unit that costs 3 or less to its owner's hand |
| Fire + Water    | Steam            | Hush an enemy unit                                            |
| Fire + Earth    | Magma            | Deal 1 damage to all enemy units                              |
| Fire + Air      | Wildfire         | Deal 2 damage to an enemy unit and 1 to its neighbours        |
| Water + Earth   | Bloom            | Restore 3 Health to all friendly characters                   |
| Water + Air     | Frost            | Freeze an enemy unit and another random enemy unit            |
| Earth + Air     | Sandstorm        | Enemy units get −1 Attack until your next turn                |
| Nature + Nature | Thornburst       | Deal 1 damage to all enemies                                  |
| Fire + Nature   | Brushfire        | Deal 2 damage to two random enemy units                       |
| Water + Nature  | Spring Rain      | Give your units +0/+2                                         |
| Earth + Nature  | Entangle         | Destroy an enemy unit with 2 or less Attack                   |
| Air + Nature    | Swarm            | Summon two 1/1 Swift Honeybees                                |
| Silk + Silk     | Brood            | Summon two Spiderlings                                        |
| Fire + Silk     | Lantern Web      | Deal 2 damage to an enemy unit and freeze it                  |
| Water + Silk    | Dewdrop Threads  | Freeze two random enemy units                                 |
| Earth + Silk    | Rootbound Cocoon | Give a friendly unit +0/+3 and Cocoon                         |
| Air + Silk      | Gossamer Drift   | Summon a Spiderling; freeze a random enemy unit               |
| Nature + Silk   | Briar Cocoon     | Give a friendly unit Barrier and Cocoon                       |

## Unit Infusion

Instead of casting a spell or glyph, pay **2 mana** and pour it into one of your units. The card's own
effect does **not** happen; instead the unit permanently gains its element's trait:

| Element | Trait                |
| ------- | -------------------- |
| Fire    | +2/+0                |
| Water   | +0/+2, Lifebond      |
| Earth   | +0/+3, Guardian      |
| Air     | +1/+1, Ranged        |
| Arcane  | +1/+1, Attunement +1 |
| Nature  | +1/+1, Barrier       |
| Silk    | +1/+1, Cocoon        |

- A unit holds at most **2 infusions**.
- The second infusion makes the unit **Ascended** and fires the Reaction of the two infused elements.
- Hush and bounce remove infusions.

## Weapons

Only a mage who wields weapons (Bramwell Briarback, the Nature mage) can use them.

- **Equip:** play a weapon card for its cost. Your hero holds it; equipping another breaks the old one. Its **Equip** effect (if any) happens right away.
- **Attack:** once per turn, click your hero to swing the weapon at an enemy unit or the enemy hero. It deals the weapon's Attack.
  - Guardians must be attacked first, unless the weapon is **Ranged**.
  - A unit hits back: your hero takes its Attack (Armor first).
  - **Lifebond** weapons heal your hero for the damage they deal.
  - "When an enemy unit attacks" Glyphs don't fire: a hero isn't a unit.
- **Durability:** each swing costs 1 Durability. At 0 the weapon breaks.
- Weapons can't be fused or infused. A weapon can be swung the turn it is equipped.

## More magic

- **Glyph:** a trap set face-down. The opponent only sees how many you have.
  - It fires once, during the opponent's turn, when its condition happens: the enemy plays a unit, an enemy unit attacks, the enemy casts a spell, or a friendly unit faints.
  - You can't set two copies of the same Glyph.
  - If an attack Glyph freezes or removes the attacker, the attack is cancelled.
- **Overcharge (N):** cast the stronger version; N of your crystals are locked next turn.
- **Echo:** after you cast it, a copy that costs 2 more (and has no Echo) returns to your hand until the end of the turn.
- **Attunement +N:** while this unit is on the board, your spells deal and restore N more.

## Keywords

| Keyword           | Meaning                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------ |
| Guardian          | Enemies must attack Guardians first (Ranged ignores this)                                  |
| Swift             | Can attack the turn it is played                                                           |
| Ranged            | Can attack any target, ignoring Guardians                                                  |
| Barrier           | Prevents the first damage this unit would take                                             |
| Lifebond          | Damage it deals also heals your hero                                                       |
| Elusive           | Enemy spells, hero powers and Reactions can't target it                                    |
| Cocoon            | When it faints, a 1/1 Spiderling with Web takes its place (before Farewell). Doesn't stack |
| Web               | Freezes any unit it deals damage to (attacking or defending)                               |
| Freeze            | The unit skips its next attack                                                             |
| Hush              | Removes text, keywords, buffs and infusions                                                |
| Arrive / Farewell | When played from hand / when it faints                                                     |
| Dawn / Dusk       | Start / end of your turn                                                                   |
| Spellsong         | After you cast a spell                                                                     |

## Heroes (hero power: 2 mana, once per turn)

| Mage                 | Element | Power                                                     |
| -------------------- | ------- | --------------------------------------------------------- |
| Marigold Emberwhisk  | Fire    | Kindle: deal 1 damage                                     |
| Ottilie Brookweather | Water   | Mend: restore 2 Health                                    |
| Barnaby Rootmantle   | Earth   | Nurture: give a friendly unit +0/+2                       |
| Pip Thistledown      | Air     | Wisp Call: summon a 1/2 Wisp                              |
| Bramwell Briarback   | Nature  | Thornbud: equip a 2/2 Thorn Switch                        |
| Moira Moonspinner    | Silk    | Spin Cocoon: give Cocoon to a friendly unit that has none |
