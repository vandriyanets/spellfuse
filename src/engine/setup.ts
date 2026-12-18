import type { ContentDB } from '../content/db';
import { type RngHolder, random, shuffle } from './rng';
import type { GameConfig, GameState, PlayerConfig, PlayerId, PlayerState } from './types';

/** The coin flip that picks who goes first when the config doesn't say. */
const FIRST_PLAYER_CHANCE = 0.5;

interface UidCounter {
  next: number;
}

function newPlayer(
  db: ContentDB,
  config: PlayerConfig,
  id: PlayerId,
  deck: PlayerState['deck'],
): PlayerState {
  const hero = db.heroes.get(config.heroId);
  if (!hero) {
    throw new Error(`Unknown hero ${config.heroId}`);
  }
  return {
    id,
    heroId: hero.id,
    element: hero.element,
    secondary: config.secondary,
    health: db.rules.startingHealth,
    maxHealth: db.rules.startingHealth,
    armor: 0,
    mana: 0,
    maxMana: 0,
    locked: 0,
    lockNext: 0,
    deck,
    hand: [],
    board: [],
    glyphs: [],
    graveyard: [],
    fatigue: 0,
    heroPowerUsed: false,
    weapon: null,
    // The wheel turns at the keeper's first Dawn, so the starting season lasts one turn.
    season: hero.keepsSeasons ? { current: db.seasons.start, turnsLeft: 1, buried: [] } : null,
    heroAttacksLeft: 0,
    fusionsThisTurn: 0,
    altar: null,
    spellsThisTurn: 0,
    spellDiscount: 0,
    mulliganed: false,
    stats: {
      played: [],
      fusions: 0,
      infusions: 0,
      ascensions: 0,
      glyphsFired: 0,
      reactions: [],
      heroPowers: 0,
      heroAttacks: 0,
    },
  };
}

function shuffledDeck(
  db: ContentDB,
  config: PlayerConfig,
  rng: RngHolder,
  uids: UidCounter,
): PlayerState['deck'] {
  for (const cardId of config.deck) {
    if (!db.cards.has(cardId)) {
      throw new Error(`Unknown card ${cardId}`);
    }
  }
  return shuffle(
    rng,
    config.deck.map((cardId) => ({ uid: uids.next++, cardId })),
  );
}

export function newGame(db: ContentDB, config: GameConfig): GameState {
  const rng: RngHolder = { rng: config.seed >>> 0 || 1 };
  random(rng);
  // Only flip the coin when the config doesn't say: the flip uses up a random number.
  const firstPlayer: PlayerId = config.firstPlayer ?? (random(rng) < FIRST_PLAYER_CHANCE ? 0 : 1);
  const uids: UidCounter = { next: 1 };
  const [firstConfig, secondConfig] = config.players;
  const players: [PlayerState, PlayerState] = [
    newPlayer(db, firstConfig, 0, shuffledDeck(db, firstConfig, rng, uids)),
    newPlayer(db, secondConfig, 1, shuffledDeck(db, secondConfig, rng, uids)),
  ];
  for (const player of players) {
    const handSize = player.id === firstPlayer ? db.rules.firstHand : db.rules.secondHand;
    player.hand = player.deck.splice(0, handSize);
  }
  return {
    turn: 0,
    active: firstPlayer,
    firstPlayer,
    phase: 'mulligan',
    winner: null,
    players,
    rng: rng.rng,
    nextUid: uids.next,
  };
}

/** Any deck description (a starter deck, an arena draft, a simulator entry). */
export interface DeckEntry {
  hero: string;
  secondary: PlayerConfig['secondary'];
  cards: string[];
}

export const playerConfigOf = (deck: DeckEntry): PlayerConfig => ({
  heroId: deck.hero,
  secondary: deck.secondary,
  deck: deck.cards,
});
