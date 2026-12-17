import type { ContentDB } from '../content/db';
import { random, shuffle } from './rng';
import type { GameConfig, GameState, PlayerId, PlayerState } from './types';

export function newGame(db: ContentDB, cfg: GameConfig): GameState {
  const holder = { rng: cfg.seed >>> 0 || 1 };
  random(holder);
  const firstPlayer: PlayerId = cfg.firstPlayer ?? (random(holder) < 0.5 ? 0 : 1);
  let uid = 1;
  const players = cfg.players.map((pc, i): PlayerState => {
    const hero = db.heroes.get(pc.heroId);
    if (!hero) throw new Error(`Unknown hero ${pc.heroId}`);
    for (const id of pc.deck) if (!db.cards.has(id)) throw new Error(`Unknown card ${id}`);
    return {
      id: i as PlayerId,
      heroId: hero.id,
      element: hero.element,
      secondary: pc.secondary,
      health: db.rules.startingHealth,
      maxHealth: db.rules.startingHealth,
      armor: 0,
      mana: 0,
      maxMana: 0,
      locked: 0,
      lockNext: 0,
      deck: shuffle(
        holder,
        pc.deck.map((cardId) => ({ uid: uid++, cardId })),
      ),
      hand: [],
      board: [],
      glyphs: [],
      graveyard: [],
      fatigue: 0,
      heroPowerUsed: false,
      weapon: null,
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
  }) as [PlayerState, PlayerState];
  for (const p of players) {
    const n = p.id === firstPlayer ? db.rules.firstHand : db.rules.secondHand;
    p.hand = p.deck.splice(0, n);
  }
  return {
    turn: 0,
    active: firstPlayer,
    firstPlayer,
    phase: 'mulligan',
    winner: null,
    players,
    rng: holder.rng,
    nextUid: uid,
  };
}
