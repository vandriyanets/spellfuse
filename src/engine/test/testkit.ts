import { expect } from 'vitest';
import { buildDB, rawContent } from '../../content/db';
import { applyAction, findUnit, newGame } from '..';
import type {
  Action,
  ApplyResult,
  CardInst,
  GameEvent,
  GameState,
  PlayerId,
  TargetRef,
  Unit,
} from '../types';
import { TEST_CARDS } from './testcards';
import { SEASON_TEST_CARDS, TEST_SEASON_HERO } from './testseasons';

const testFiles = Object.fromEntries(
  [...TEST_CARDS, ...SEASON_TEST_CARDS].map((card) => [
    `/content/cards/${card.element}/${card.id}.json`,
    card,
  ]),
);
export const db = buildDB({
  ...rawContent,
  cards: { ...rawContent.cards, ...testFiles },
  heroes: [...(rawContent.heroes as unknown[]), TEST_SEASON_HERO],
});

const DECK_SIZE = 30;
const DEFAULT_SEED = 42;

export const filler = (count = DECK_SIZE, cardId = 'test-filler'): string[] =>
  Array.from({ length: count }, () => cardId);

interface StartOptions {
  deck0?: string[];
  deck1?: string[];
  hero0?: string;
  hero1?: string;
  seed?: number;
}

/** A game past the mulligan with player 0 active on turn 1. */
export function startGame(options: StartOptions = {}): GameState {
  let state = newGame(db, {
    seed: options.seed ?? DEFAULT_SEED,
    firstPlayer: 0,
    players: [
      { heroId: options.hero0 ?? 'hero-fire', secondary: 'water', deck: options.deck0 ?? filler() },
      { heroId: options.hero1 ?? 'hero-earth', secondary: 'air', deck: options.deck1 ?? filler() },
    ],
  });
  state = act(state, { type: 'mulligan', player: 0, replace: [] });
  state = act(state, { type: 'mulligan', player: 1, replace: [] });
  return state;
}

export let lastEvents: GameEvent[] = [];

/** Matches an event of `type` with at least `fields`: `expect(lastEvents).toContainEqual(emitted('reaction', { reaction: 'tide' }))`. */
export const emitted = (type: GameEvent['type'], fields: object = {}): unknown =>
  expect.objectContaining({ type, ...fields });

export function act(state: GameState, action: Action): GameState {
  const result = applyAction(db, state, action);
  if (result.error) {
    throw new Error(`Action ${action.type} failed: ${result.error.code}`);
  }
  lastEvents = result.events;
  return result.state;
}

export function tryAct(state: GameState, action: Action): ApplyResult {
  return applyAction(db, state, action);
}

/** Put a unit directly on a board (ready to attack). Mutates the state. */
export function put(state: GameState, pid: PlayerId, cardId: string, patch: Partial<Unit> = {}): Unit {
  const def = db.cards.get(cardId);
  if (!def) {
    throw new Error(`Unknown test card ${cardId}`);
  }
  const placed: Unit = {
    uid: state.nextUid++,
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
  state.players[pid].board.push(placed);
  return placed;
}

/** Add a card to a hand. Mutates the state. */
export function give(state: GameState, pid: PlayerId, cardId: string): CardInst {
  const inst = { uid: state.nextUid++, cardId };
  state.players[pid].hand.push(inst);
  return inst;
}

export function setMana(state: GameState, pid: PlayerId, mana: number): void {
  state.players[pid].mana = mana;
  state.players[pid].maxMana = Math.max(state.players[pid].maxMana, mana);
}

/** The unit with `uid` on either board, or undefined once it has left. */
export const unit = (state: GameState, uid: number): Unit | undefined => findUnit(state, uid)?.unit;

/** Like `unit`, but fails the test if the unit is gone. */
export function unitOrFail(state: GameState, uid: number): Unit {
  const found = unit(state, uid);
  if (!found) {
    throw new Error(`Unit ${uid} is not on the board`);
  }
  return found;
}

/** The card at `index` in a hand (negative counts from the end), failing the test if there is none. */
export function handCard(state: GameState, pid: PlayerId, index: number): CardInst {
  const card = state.players[pid].hand.at(index);
  if (!card) {
    throw new Error(`Player ${pid} has no card at hand index ${index}`);
  }
  return card;
}

/** The unit at `index` on a board (negative counts from the right), failing the test if there is none. */
export function boardUnitAt(state: GameState, pid: PlayerId, index: number): Unit {
  const found = state.players[pid].board.at(index);
  if (!found) {
    throw new Error(`Player ${pid} has no unit at board index ${index}`);
  }
  return found;
}

export const unitTarget = (target: { uid: number }): TargetRef => ({ kind: 'unit', uid: target.uid });
export const heroTarget = (player: PlayerId): TargetRef => ({ kind: 'hero', player });

/** Pass both turns so `pid` is active again. */
export function passRound(state: GameState): GameState {
  return act(act(state, { type: 'endTurn' }), { type: 'endTurn' });
}
