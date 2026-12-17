import { buildDB, rawContent } from '../../content/db';
import { applyAction, findUnit, newGame } from '..';
import type { Action, CardInst, GameEvent, GameState, PlayerId, TargetRef, Unit } from '../types';
import { TEST_CARDS } from './testcards';
import { SEASON_TEST_CARDS, TEST_SEASON_HERO } from './testseasons';

const testFiles = Object.fromEntries(
  [...TEST_CARDS, ...SEASON_TEST_CARDS].map((c) => [`/content/cards/${c.element}/${c.id}.json`, c]),
);
export const db = buildDB({
  ...rawContent,
  cards: { ...rawContent.cards, ...testFiles },
  heroes: [...(rawContent.heroes as unknown[]), TEST_SEASON_HERO],
});

export const filler = (n = 30, id = 'test-filler') => Array.from({ length: n }, () => id);

/** A game past the mulligan with player 0 active on turn 1. */
export function startGame(
  opts: { deck0?: string[]; deck1?: string[]; hero0?: string; hero1?: string; seed?: number } = {},
) {
  let s = newGame(db, {
    seed: opts.seed ?? 42,
    firstPlayer: 0,
    players: [
      { heroId: opts.hero0 ?? 'hero-fire', secondary: 'water', deck: opts.deck0 ?? filler() },
      { heroId: opts.hero1 ?? 'hero-earth', secondary: 'air', deck: opts.deck1 ?? filler() },
    ],
  });
  s = act(s, { type: 'mulligan', player: 0, replace: [] });
  s = act(s, { type: 'mulligan', player: 1, replace: [] });
  return s;
}

export let lastEvents: GameEvent[] = [];

export function act(s: GameState, a: Action): GameState {
  const r = applyAction(db, s, a);
  if (r.error) throw new Error(`Action ${a.type} failed: ${r.error}`);
  lastEvents = r.events;
  return r.state;
}

export function tryAct(s: GameState, a: Action) {
  return applyAction(db, s, a);
}

/** Put a unit directly on a board (ready to attack). Mutates the state. */
export function put(s: GameState, pid: PlayerId, cardId: string, patch: Partial<Unit> = {}): Unit {
  const def = db.cards.get(cardId)!;
  const u: Unit = {
    uid: s.nextUid++,
    cardId,
    owner: pid,
    attack: def.attack ?? 0,
    health: def.health ?? 1,
    maxHealth: def.health ?? 1,
    keywords: [...(def.keywords ?? [])],
    attunement: def.attunement ?? 0,
    effects: def.effects,
    infusions: [],
    ascended: false,
    hushed: false,
    frozen: false,
    frozenTurn: 0,
    attacksLeft: 1,
    summonedTurn: 0,
    mods: [],
    ...patch,
  };
  s.players[pid].board.push(u);
  return u;
}

/** Add a card to a hand. Mutates the state. */
export function give(s: GameState, pid: PlayerId, cardId: string): CardInst {
  const inst = { uid: s.nextUid++, cardId };
  s.players[pid].hand.push(inst);
  return inst;
}

export function setMana(s: GameState, pid: PlayerId, n: number) {
  s.players[pid].mana = n;
  s.players[pid].maxMana = Math.max(s.players[pid].maxMana, n);
}

export const unit = (s: GameState, uid: number) => findUnit(s, uid)?.unit;
export const U = (u: { uid: number }): TargetRef => ({ kind: 'unit', uid: u.uid });
export const H = (player: PlayerId): TargetRef => ({ kind: 'hero', player });

/** Pass both turns so `pid` is active again. */
export function passRound(s: GameState) {
  return act(act(s, { type: 'endTurn' }), { type: 'endTurn' });
}
