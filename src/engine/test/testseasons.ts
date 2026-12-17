import { spell, unit } from './testcards';

/** A test mage who keeps the Wheel of the Year, with Hazel's Turn the Page as the power. */
export const TEST_SEASON_HERO = {
  id: 'test-hero-seasons',
  name: 'test-hero-seasons',
  title: 'Test keeper of the wheel',
  element: 'earth',
  keepsSeasons: true,
  power: {
    name: 'Turn the Page',
    effects: [{ do: 'advanceSeason' }, { do: 'seasonGift' }],
    art: { image: 'art/powers/power-test.png', prompt: 'Test card art prompt, not used in the game.' },
  },
  flavor: '',
  art: { image: 'art/heroes/test-hero-seasons.png', prompt: 'Test card art prompt, not used in the game.' },
};

/** Fixed season cards for rule tests. */
export const SEASON_TEST_CARDS = [
  unit('test-turner', 'earth', 2, 1, 3, {
    effects: [{ on: 'season', do: 'buff', attack: 1, health: 0, target: 'self' }],
  }),
  unit('test-bloomer', 'earth', 2, 0, 2, {
    effects: [{ on: 'season', if: { season: 'spring' }, do: 'buff', attack: 0, health: 5, target: 'self' }],
  }),
  unit('test-snowdrop', 'earth', 1, 1, 2, {
    effects: [
      { on: 'arrive', if: { season: 'winter' }, do: 'giveKeyword', keyword: 'guardian', target: 'self' },
    ],
  }),
  unit('test-bulb', 'earth', 2, 2, 1, { keywords: ['perennial'] }),
  unit('test-leafdrop', 'earth', 1, 1, 1, { effects: [{ on: 'farewell', do: 'armor', amount: 2 }] }),
  spell('test-preserve', 'earth', 1, [{ do: 'holdSeason' }]),
  spell('test-first-frost', 'earth', 1, [{ do: 'setSeason', season: 'winter' }]),
  spell('test-year', 'earth', 3, [{ do: 'advanceSeason', amount: 4 }]),
];
