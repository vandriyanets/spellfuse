import { cardScore } from '../balance/score';
import type { ContentDB } from '../content/db';
import type { Keyword } from '../content/schema';
import { alive, atk, has } from '../engine';
import { type GameState, other, type PlayerId, type PlayerState, type Unit } from '../engine/types';

export interface Persona {
  /** Weight on the enemy hero's health: >1 plays more aggressively. */
  aggression: number;
  /** Weight on cards in hand. */
  cardValue: number;
}

export const DEFAULT_PERSONA: Persona = {
  aggression: Number(globalThis.process?.env?.SF_AGGRESSION ?? 1),
  cardValue: 1.9,
};

const KW: Partial<Record<Keyword, (a: number) => number>> = {
  guardian: () => 1.2,
  barrier: (a) => 0.5 * a + 1,
  lifebond: (a) => 0.4 * a,
  ranged: () => 0.7,
  elusive: () => 0.6,
  // A Cocoon leaves a 1/1 Web Spiderling behind; Web freezes what the unit hits.
  cocoon: () => 2,
  web: (a) => (a > 0 ? 0.8 : 0),
};

export function unitValue(u: Unit): number {
  if (!alive(u)) return 0;
  const a = atk(u);
  const h = u.health;
  let v = 1.1 * a + 0.9 * h + 0.25 * Math.min(a, h);
  for (const k of u.keywords) v += KW[k]?.(a) ?? 0;
  v += u.attunement * 1.5;
  if (u.effects.some((e) => e.on === 'dawn' || e.on === 'dusk' || e.on === 'spellsong')) v += 1.5;
  if (u.frozen) v -= 0.4 * a;
  return v;
}

export function heroValue(p: PlayerState): number {
  const e = p.health + p.armor;
  if (p.health <= 0) return -1000;
  return 2 * Math.min(e, 10) + 1.3 * Math.min(Math.max(e - 10, 0), 10) + 0.8 * Math.max(e - 20, 0);
}

/** A held weapon: each remaining swing is worth most of its Attack (units hit back). */
export function weaponValue(p: PlayerState): number {
  const w = p.weapon;
  if (!w) return 0;
  const kw = (w.keywords.includes('lifebond') ? 0.3 : 0) + (w.keywords.includes('ranged') ? 0.2 : 0);
  return (0.7 + kw) * Math.max(0, w.attack) * Math.min(w.durability, 4);
}

const glyphCache = new Map<string, number>();
/** A set glyph is worth most of its printed value; hidden enemy glyphs get an average. */
function glyphValue(db: ContentDB, cardId: string) {
  let v = glyphCache.get(cardId);
  if (v === undefined) {
    const def = db.cards.get(cardId);
    v = def ? 0.75 * cardScore(db, def) : 3.5;
    glyphCache.set(cardId, v);
  }
  return v;
}

/** Damage `attacker` side could push through next turn, roughly. */
function threat(attacker: PlayerState, defender: PlayerState) {
  const weapon = attacker.weapon ? Math.max(0, attacker.weapon.attack) : 0;
  const atkSum = attacker.board.filter((u) => alive(u) && !u.frozen).reduce((n, u) => n + atk(u), weapon);
  const wall = defender.board.filter((u) => alive(u) && has(u, 'guardian')).reduce((n, u) => n + u.health, 0);
  return Math.max(0, atkSum - wall * 0.6);
}

/** Static evaluation of a state from `me`'s point of view. Higher is better. */
export function evaluate(
  db: ContentDB,
  s: GameState,
  me: PlayerId,
  persona: Persona = DEFAULT_PERSONA,
): number {
  if (s.phase === 'over') {
    if (s.winner === me) return 1e5;
    if (s.winner === 'draw') return -2e3;
    return -1e5;
  }
  const m = s.players[me];
  const o = s.players[other(me)];
  let score = heroValue(m) - persona.aggression * heroValue(o);
  score += weaponValue(m) - weaponValue(o);
  for (const u of m.board) score += unitValue(u);
  for (const u of o.board) score -= unitValue(u);
  score += persona.cardValue * Math.min(m.hand.filter((c) => !c.echo).length, 9);
  score -= 1.6 * Math.min(o.hand.length, 9);
  for (const g of m.glyphs) score += glyphValue(db, g.cardId);
  for (const g of o.glyphs) score -= glyphValue(db, g.cardId);
  score -= 1.2 * m.lockNext;
  const incoming = threat(o, m);
  if (incoming >= m.health + m.armor) score -= 250;
  else score -= 0.15 * incoming;
  const outgoing = threat(m, o);
  if (s.active !== me && outgoing >= o.health + o.armor) score += 60;
  return score;
}
