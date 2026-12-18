import { cardScore } from '../balance/score';
import type { ContentDB } from '../content/db';
import { alive, attackOf, has } from '../engine';
import { type GameState, other, type PlayerId, type PlayerState } from '../engine/types';
import { DEFAULT_PERSONA, heroValue, type Persona, unitValue, weaponValue } from './valuation';
import { GLYPH_WEIGHT, STATE_WEIGHT } from './weights';

export { DEFAULT_PERSONA, type Persona } from './valuation';

/** Glyph values per content database (tests and simulations use their own databases). */
const glyphCache = new WeakMap<ContentDB, Map<string, number>>();

/** A set glyph is worth most of its printed value; hidden enemy glyphs get an average. */
function glyphValue(db: ContentDB, cardId: string): number {
  let values = glyphCache.get(db);
  if (!values) {
    values = new Map();
    glyphCache.set(db, values);
  }
  let value = values.get(cardId);
  if (value === undefined) {
    const def = db.cards.get(cardId);
    value = def ? GLYPH_WEIGHT.ofCardScore * cardScore(db, def) : GLYPH_WEIGHT.hidden;
    values.set(cardId, value);
  }
  return value;
}

/** Damage `attacker` side could push through next turn, roughly. */
function threat(attacker: PlayerState, defender: PlayerState): number {
  const weapon = attacker.weapon ? Math.max(0, attacker.weapon.attack) : 0;
  const ready = attacker.board.filter((unit) => alive(unit) && !unit.frozen);
  const attackTotal = ready.reduce((total, unit) => total + attackOf(unit), weapon);
  const guardians = defender.board.filter((unit) => alive(unit) && has(unit, 'guardian'));
  const wall = guardians.reduce((total, unit) => total + unit.health, 0);
  return Math.max(0, attackTotal - wall * STATE_WEIGHT.guardianWallShare);
}

function outcomeScore(state: GameState, me: PlayerId): number {
  if (state.winner === me) {
    return STATE_WEIGHT.win;
  }
  return state.winner === 'draw' ? STATE_WEIGHT.draw : STATE_WEIGHT.loss;
}

interface Sides {
  mine: PlayerState;
  theirs: PlayerState;
}

/** Adds hand, glyphs and Overcharge locks (the resources not yet on the table) to `score`, in order. */
function withResources(db: ContentDB, score: number, { mine, theirs }: Sides, persona: Persona): number {
  const keptCards = mine.hand.filter((card) => !card.echo).length;
  let total = score + persona.cardValue * Math.min(keptCards, STATE_WEIGHT.maxCountedHand);
  total -= STATE_WEIGHT.enemyCard * Math.min(theirs.hand.length, STATE_WEIGHT.maxCountedHand);
  for (const glyph of mine.glyphs) {
    total += glyphValue(db, glyph.cardId);
  }
  for (const glyph of theirs.glyphs) {
    total -= glyphValue(db, glyph.cardId);
  }
  return total - STATE_WEIGHT.lockedMana * mine.lockNext;
}

/** Static evaluation of a state from `me`'s point of view. Higher is better. */
export function evaluate(
  db: ContentDB,
  state: GameState,
  me: PlayerId,
  persona: Persona = DEFAULT_PERSONA,
): number {
  if (state.phase === 'over') {
    return outcomeScore(state, me);
  }
  const mine = state.players[me];
  const theirs = state.players[other(me)];
  let score = heroValue(mine) - persona.aggression * heroValue(theirs);
  score += weaponValue(mine) - weaponValue(theirs);
  for (const unit of mine.board) {
    score += unitValue(unit);
  }
  for (const unit of theirs.board) {
    score -= unitValue(unit);
  }
  score = withResources(db, score, { mine, theirs }, persona);
  const incoming = threat(theirs, mine);
  if (incoming >= mine.health + mine.armor) {
    score += STATE_WEIGHT.lethalIncoming;
  } else {
    score -= STATE_WEIGHT.incomingPerDamage * incoming;
  }
  const outgoing = threat(mine, theirs);
  if (state.active !== me && outgoing >= theirs.health + theirs.armor) {
    score += STATE_WEIGHT.lethalOutgoing;
  }
  return score;
}
