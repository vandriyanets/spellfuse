import type { CoreElement, SecondaryElement } from '../src/content/schema';

/** A starter deck before it is built: its theme, elements and text. */
export interface DeckSpec {
  id: string;
  name: string;
  main: CoreElement;
  secondary: SecondaryElement;
  description: string;
}

/** The starter decks scripts/build-decks.ts builds into content/decks.json. */
export const DECK_SPECS: DeckSpec[] = [
  {
    id: 'wildfire-run',
    name: 'Wildfire Run',
    main: 'fire',
    secondary: 'air',
    description: 'Fast and fiery: Swift units, burn spells and Wildfire fusions.',
  },
  {
    id: 'kiln-and-clay',
    name: 'Kiln & Clay',
    main: 'fire',
    secondary: 'earth',
    description: 'Sturdy Guardians hold the line while Magma fusions scorch the board.',
  },
  {
    id: 'kettle-brew',
    name: 'Kettle Brew',
    main: 'water',
    secondary: 'fire',
    description: 'Spell-heavy control: Steam fusions, freezes and card draw.',
  },
  {
    id: 'frostwind',
    name: 'Frostwind',
    main: 'water',
    secondary: 'air',
    description: 'Tempo and tricks: freeze, bounce and Frost fusions.',
  },
  {
    id: 'bramble-marsh',
    name: 'Bramble Marsh',
    main: 'earth',
    secondary: 'water',
    description: 'Growing Guardians and Bloom healing. Outlast, then overwhelm.',
  },
  {
    id: 'dust-devils',
    name: 'Dust Devils',
    main: 'air',
    secondary: 'earth',
    description: 'Flood the board with Wisps and Stonelings, then Sandstorm.',
  },
  {
    id: 'thornwood-vanguard',
    name: 'Thornwood Vanguard',
    main: 'nature',
    secondary: 'fire',
    description: 'Bramwell takes up his blades: weapons, honeybees and Brushfire fusions.',
  },
  {
    id: 'silk-and-frost',
    name: 'Silk & Frost',
    main: 'silk',
    secondary: 'water',
    description:
      'Moira spins her web: freeze the enemy, wrap your units in Cocoons, feast on what is frozen.',
  },
  {
    id: 'turning-year',
    name: 'Turning Year',
    main: 'harvest',
    secondary: 'earth',
    description:
      'Hazel waits for her season: Perennials and Guardians outlast the winter and come back in spring.',
  },
  {
    id: 'bonfire-night',
    name: 'Bonfire Night',
    main: 'harvest',
    secondary: 'fire',
    description:
      'Hazel races the seasons: Midsummer Flares in Summer, Geese in Autumn, and Arcane tricks in between.',
  },
];
