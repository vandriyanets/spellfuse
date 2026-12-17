/** Fixed cards for rule tests, so balance tuning of the real content never breaks them. */
const art = (id: string) => ({
  image: `art/cards/${id}.png`,
  prompt: 'Test card art prompt, not used in the game.',
});
type Raw = Record<string, unknown>;
export const unit = (
  id: string,
  element: string,
  cost: number,
  attack: number,
  health: number,
  extra: Raw = {},
): Raw => ({
  id,
  name: id,
  element,
  type: 'unit',
  rarity: 'common',
  cost,
  attack,
  health,
  effects: [],
  flavor: '',
  art: art(id),
  ...extra,
});
export const spell = (id: string, element: string, cost: number, effects: Raw[], extra: Raw = {}): Raw => ({
  id,
  name: id,
  element,
  type: 'spell',
  rarity: 'common',
  cost,
  effects,
  flavor: '',
  art: art(id),
  ...extra,
});
const glyph = (id: string, element: string, cost: number, when: string, effects: Raw[]): Raw => ({
  id,
  name: id,
  element,
  type: 'glyph',
  rarity: 'common',
  cost,
  glyph: { when },
  effects,
  flavor: '',
  art: art(id),
});

const weapon = (id: string, cost: number, attack: number, durability: number, extra: Raw = {}): Raw => ({
  id,
  name: id,
  element: 'nature',
  type: 'weapon',
  rarity: 'common',
  cost,
  attack,
  durability,
  effects: [],
  flavor: '',
  art: art(id),
  ...extra,
});

export const TEST_CARDS: Raw[] = [
  unit('test-filler', 'earth', 1, 1, 2, { keywords: ['guardian'] }),
  unit('test-wall', 'earth', 4, 3, 6, { keywords: ['guardian'] }),
  unit('test-guard', 'earth', 2, 1, 4, { keywords: ['guardian'] }),
  unit('test-scout', 'fire', 2, 2, 2, { keywords: ['swift'] }),
  unit('test-archer', 'air', 2, 2, 2, { keywords: ['ranged'] }),
  unit('test-beetle', 'earth', 1, 1, 1, { keywords: ['barrier'] }),
  unit('test-heron', 'water', 2, 2, 3, { keywords: ['lifebond'] }),
  unit('test-glowfly', 'arcane', 1, 1, 1, { attunement: 1 }),
  unit('test-hedgehog', 'fire', 2, 2, 2, {
    effects: [{ on: 'farewell', do: 'damage', amount: 1, target: 'random-enemy-unit' }],
  }),
  unit('test-kingfisher', 'water', 1, 1, 1, {
    effects: [{ on: 'arrive', do: 'freeze', target: 'enemy-unit' }],
  }),
  unit('test-sprite', 'fire', 1, 1, 1, {
    effects: [{ on: 'spellsong', do: 'buff', attack: 1, health: 0, target: 'self' }],
  }),
  unit('test-matron', 'fire', 4, 3, 5, {
    effects: [{ on: 'spellsong', do: 'damage', amount: 1, target: 'random-enemy-character' }],
  }),
  spell('test-flick', 'fire', 1, [{ do: 'damage', amount: 2, target: 'any-character' }]),
  spell('test-boil', 'fire', 2, [{ do: 'damage', amount: 3, target: 'enemy-unit' }], {
    overcharge: { lock: 2, effects: [{ do: 'damage', amount: 5, target: 'enemy-unit' }] },
  }),
  spell('test-big-fire', 'fire', 6, [{ do: 'damage', amount: 2, target: 'all-enemy-units' }]),
  spell('test-dart', 'air', 1, [{ do: 'damage', amount: 1, target: 'any-character' }], { echo: true }),
  spell('test-cyclone', 'air', 2, [{ do: 'damage', amount: 3, target: 'enemy-unit' }], { echo: true }),
  spell('test-puff', 'air', 1, [{ do: 'bounce', target: 'enemy-unit', filter: { maxCost: 2 } }]),
  spell('test-balm', 'earth', 1, [{ do: 'buff', attack: 1, health: 3, target: 'friendly-unit' }]),
  spell('test-nip', 'water', 1, [
    { do: 'damage', amount: 1, target: 'enemy-unit' },
    { do: 'freeze', target: 'enemy-unit' },
  ]),
  spell('test-glimmer', 'arcane', 1, [{ do: 'draw', amount: 1 }]),
  spell('test-study', 'water', 3, [{ do: 'draw', amount: 2 }]),
  glyph('test-snare', 'fire', 2, 'enemy-unit-played', [{ do: 'damage', amount: 4, target: 'trigger-unit' }]),
  glyph('test-counter', 'water', 3, 'enemy-spell', [{ do: 'counter' }]),
  glyph('test-pond', 'water', 2, 'enemy-attacks', [{ do: 'freeze', target: 'trigger-unit' }]),
  weapon('test-sword', 2, 3, 2),
  weapon('test-leech', 2, 2, 2, { keywords: ['lifebond'] }),
  weapon('test-bow', 3, 2, 3, {
    keywords: ['ranged'],
    effects: [{ do: 'damage', amount: 1, target: 'enemy-unit' }],
  }),
  spell('test-hone', 'nature', 1, [{ do: 'buffWeapon', attack: 1, durability: 1 }]),
  spell('test-if-armed', 'nature', 1, [{ do: 'draw', amount: 1, if: { hasWeapon: true } }]),
  unit('test-smith', 'nature', 2, 1, 1, {
    effects: [{ on: 'arrive', do: 'equip', token: 'token-bramble-blade' }],
  }),
];
