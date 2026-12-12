import type { ContentDB } from '../content/db';
import {
  type CardDef,
  type Effect,
  type Element,
  type GlyphWhen,
  isPickTarget,
  type Keyword,
  type PickTarget,
  type ReactionDef,
} from '../content/schema';
import { cloneState } from './clone';
import { randInt, random, shuffle } from './rng';
import {
  type Action,
  type ApplyResult,
  type CardInst,
  type GameConfig,
  type GameEvent,
  type GameState,
  HIDDEN,
  other,
  type PlayerId,
  type PlayerState,
  type SpellPlay,
  type TargetRef,
  type Unit,
} from './types';

export class RuleError extends Error {}
const fail = (msg: string): never => {
  throw new RuleError(msg);
};

interface Ctx {
  db: ContentDB;
  s: GameState;
  ev: GameEvent[];
  depth: number;
}

export type SourceKind = 'spell' | 'unit' | 'power' | 'reaction' | 'glyph';
interface Source {
  kind: SourceKind;
  player: PlayerId;
  cardId?: string;
  unitUid?: number;
  unitIndex?: number;
  triggerUnit?: number;
  triggerCard?: string;
  counter?: { countered: boolean };
}

// ───────────────────────────── helpers ─────────────────────────────

export const heroRef = (player: PlayerId): TargetRef => ({ kind: 'hero', player });
export const unitRef = (u: Unit): TargetRef => ({ kind: 'unit', uid: u.uid });
export const sameRef = (a: TargetRef, b: TargetRef) =>
  a.kind === b.kind &&
  (a.kind === 'hero' ? a.player === (b as typeof a).player : a.uid === (b as typeof a).uid);

export const has = (u: Unit, k: Keyword) => u.keywords.includes(k);
export const atk = (u: Unit) => Math.max(0, u.attack + u.mods.reduce((n, m) => n + m.attack, 0));
export const alive = (u: Unit) => u.health > 0;
/** Function form avoids TypeScript narrowing `phase` across calls that may end the game. */
export const isOver = (s: GameState) => s.phase === 'over';

export function findUnit(s: GameState, uid: number | undefined) {
  if (uid === undefined) return null;
  for (const p of s.players) {
    const index = p.board.findIndex((u) => u.uid === uid);
    if (index >= 0) return { unit: p.board[index]!, player: p.id, index };
  }
  return null;
}

export function attunementOf(s: GameState, pid: PlayerId) {
  return s.players[pid].board.reduce((n, u) => n + (alive(u) ? u.attunement : 0), 0);
}

export function costOf(db: ContentDB, inst: CardInst): number {
  const def = db.cards.get(inst.cardId);
  if (!def) return 99;
  return def.cost + (inst.echo ? db.rules.echoCostIncrease : 0);
}

/** Mana actually paid for a single spell (applies the pending spell discount). */
export function spellCost(db: ContentDB, p: PlayerState, inst: CardInst) {
  return Math.max(0, costOf(db, inst) - p.spellDiscount);
}

export function fusionCost(db: ContentDB, p: PlayerState, a: CardInst, b: CardInst) {
  return Math.max(0, costOf(db, a) + costOf(db, b) - db.rules.fusionDiscount - p.spellDiscount);
}

const ELEMENT_ORDER: Element[] = ['fire', 'water', 'earth', 'air'];
/** Reaction key for two elements. Arcane is a wildcard; Arcane+Arcane is 'prism' (choose any). */
export function reactionKeyFor(a: Element, b: Element): string {
  if (a === 'arcane' && b === 'arcane') return 'prism';
  const x = a === 'arcane' ? b : a;
  const y = b === 'arcane' ? a : b;
  const [p, q] = ELEMENT_ORDER.indexOf(x) <= ELEMENT_ORDER.indexOf(y) ? [x, y] : [y, x];
  return `${p}+${q}`;
}

export function reactionFor(db: ContentDB, key: string, prism?: string): ReactionDef | null {
  if (key === 'prism') return prism ? (db.elements.reactions[prism] ?? null) : null;
  return db.elements.reactions[key] ?? null;
}

export function pickSpecOf(effects: Effect[]) {
  const e = effects.find((x) => isPickTarget(x.target));
  return e ? { target: e.target as PickTarget, filter: effects.find((x) => x.filter)?.filter } : null;
}

export function canAttack(s: GameState, u: Unit) {
  return (
    u.attacksLeft > 0 &&
    !u.frozen &&
    alive(u) &&
    atk(u) > 0 &&
    u.owner === s.active &&
    (u.summonedTurn < s.turn || has(u, 'swift'))
  );
}

/** Valid choices for a picked target. Elusive enemy units can't be chosen by spells, powers or reactions. */
export function pickCandidates(
  db: ContentDB,
  s: GameState,
  pid: PlayerId,
  spec: PickTarget,
  opts: { kind: SourceKind; filter?: { maxCost?: number; maxAttack?: number }; excludeUid?: number },
): TargetRef[] {
  const me = s.players[pid];
  const op = s.players[other(pid)];
  const ok = (u: Unit) =>
    alive(u) &&
    u.uid !== opts.excludeUid &&
    (opts.filter?.maxCost === undefined || (db.cards.get(u.cardId)?.cost ?? 0) <= opts.filter.maxCost) &&
    (opts.filter?.maxAttack === undefined || atk(u) <= opts.filter.maxAttack);
  const mine = me.board.filter(ok).map(unitRef);
  const theirs = op.board.filter((u) => ok(u) && !(opts.kind !== 'unit' && has(u, 'elusive'))).map(unitRef);
  switch (spec) {
    case 'any-character':
      return [heroRef(pid), heroRef(op.id), ...mine, ...theirs];
    case 'enemy-character':
      return [heroRef(op.id), ...theirs];
    case 'enemy-unit':
      return theirs;
    case 'friendly-unit':
      return mine;
    case 'any-unit':
      return [...mine, ...theirs];
    case 'friendly-character':
      return [heroRef(pid), ...mine];
  }
}

export function attackTargets(s: GameState, attacker: Unit): TargetRef[] {
  const op = s.players[other(attacker.owner)];
  const units = op.board.filter(alive);
  const guards = units.filter((u) => has(u, 'guardian'));
  if (guards.length && !has(attacker, 'ranged')) return guards.map(unitRef);
  return [heroRef(op.id), ...units.map(unitRef)];
}

// ───────────────────────────── core effects ─────────────────────────────

function cardDef(ctx: Ctx, id: string): CardDef | undefined {
  return ctx.db.cards.get(id);
}

function makeUnit(ctx: Ctx, def: CardDef, owner: PlayerId): Unit {
  return {
    uid: ctx.s.nextUid++,
    cardId: def.id,
    owner,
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
    summonedTurn: ctx.s.turn,
    mods: [],
  };
}

function dealDamage(ctx: Ctx, t: TargetRef, amount: number, sourceUnit?: Unit): number {
  if (amount <= 0) return 0;
  if (t.kind === 'hero') {
    const p = ctx.s.players[t.player];
    const absorbed = Math.min(p.armor, amount);
    p.armor -= absorbed;
    p.health -= amount - absorbed;
  } else {
    const f = findUnit(ctx.s, t.uid);
    if (!f) return 0;
    if (has(f.unit, 'barrier')) {
      f.unit.keywords = f.unit.keywords.filter((k) => k !== 'barrier');
      ctx.ev.push({ t: 'barrier', unit: f.unit.uid });
      return 0;
    }
    f.unit.health -= amount;
  }
  ctx.ev.push({ t: 'damage', target: t, amount });
  if (sourceUnit && has(sourceUnit, 'lifebond')) heal(ctx, heroRef(sourceUnit.owner), amount);
  return amount;
}

function heal(ctx: Ctx, t: TargetRef, amount: number) {
  if (amount <= 0) return;
  const obj = t.kind === 'hero' ? ctx.s.players[t.player] : findUnit(ctx.s, t.uid)?.unit;
  if (!obj || obj.health <= 0) return;
  const before = obj.health;
  obj.health = Math.min(obj.maxHealth, obj.health + amount);
  if (obj.health > before) ctx.ev.push({ t: 'heal', target: t, amount: obj.health - before });
}

function drawCards(ctx: Ctx, pid: PlayerId, n: number) {
  const p = ctx.s.players[pid];
  for (let i = 0; i < n; i++) {
    const c = p.deck.shift();
    if (!c) {
      p.fatigue++;
      ctx.ev.push({ t: 'fatigue', player: pid, amount: p.fatigue });
      dealDamage(ctx, heroRef(pid), p.fatigue);
      continue;
    }
    if (p.hand.length >= ctx.db.rules.handLimit) {
      p.graveyard.push(c.cardId);
      ctx.ev.push({ t: 'burn', player: pid, cardId: c.cardId });
      continue;
    }
    p.hand.push(c);
    ctx.ev.push({ t: 'draw', player: pid, cardId: c.cardId });
  }
}

function addCardToHand(ctx: Ctx, pid: PlayerId, cardId: string, echo = false) {
  const p = ctx.s.players[pid];
  if (p.hand.length >= ctx.db.rules.handLimit) {
    ctx.ev.push({ t: 'burn', player: pid, cardId });
    return;
  }
  p.hand.push({ uid: ctx.s.nextUid++, cardId, ...(echo ? { echo: true } : {}) });
  ctx.ev.push(echo ? { t: 'echo', player: pid, cardId } : { t: 'draw', player: pid, cardId });
}

function summon(ctx: Ctx, pid: PlayerId, tokenId: string, src: Source) {
  const p = ctx.s.players[pid];
  if (p.board.length >= ctx.db.rules.boardSize) return;
  const def = cardDef(ctx, tokenId);
  if (!def) return;
  const u = makeUnit(ctx, def, pid);
  const at = findUnit(ctx.s, src.unitUid);
  let index = p.board.length;
  if (at && at.player === pid) index = at.index + 1;
  else if (src.unitIndex !== undefined) index = Math.min(src.unitIndex, p.board.length);
  p.board.splice(index, 0, u);
  ctx.ev.push({ t: 'summon', player: pid, unit: u.uid, cardId: u.cardId });
}

function hushUnit(ctx: Ctx, u: Unit) {
  const def = cardDef(ctx, u.cardId);
  u.keywords = [];
  u.effects = [];
  u.attunement = 0;
  u.infusions = [];
  u.ascended = false;
  u.mods = [];
  u.frozen = false;
  u.attack = def?.attack ?? 0;
  u.maxHealth = def?.health ?? 1;
  u.health = Math.min(u.health, u.maxHealth);
  u.hushed = true;
  ctx.ev.push({ t: 'hush', unit: u.uid });
}

function bounceUnit(ctx: Ctx, u: Unit) {
  const p = ctx.s.players[u.owner];
  p.board = p.board.filter((x) => x.uid !== u.uid);
  ctx.ev.push({ t: 'bounce', player: u.owner, unit: u.uid, cardId: u.cardId });
  if (p.hand.length < ctx.db.rules.handLimit) p.hand.push({ uid: ctx.s.nextUid++, cardId: u.cardId });
  else p.graveyard.push(u.cardId);
}

function transformUnit(ctx: Ctx, u: Unit, tokenId: string) {
  const def = cardDef(ctx, tokenId);
  const f = findUnit(ctx.s, u.uid);
  if (!def || !f) return;
  const nu = makeUnit(ctx, def, u.owner);
  ctx.s.players[f.player].board[f.index] = nu;
  ctx.ev.push({ t: 'transform', unit: nu.uid, cardId: def.id });
}

function addKeyword(u: Unit, k: Keyword) {
  if (!u.keywords.includes(k)) u.keywords.push(k);
}

function resolveTargets(
  ctx: Ctx,
  e: Effect,
  src: Source,
  picked: TargetRef | undefined,
  pickedPos: { player: PlayerId; index: number } | undefined,
): TargetRef[] {
  const s = ctx.s;
  const me = s.players[src.player];
  const op = s.players[other(src.player)];
  const aliveRefs = (p: PlayerState, except?: number) =>
    p.board.filter((u) => alive(u) && u.uid !== except).map(unitRef);
  const chooseRandom = (pool: TargetRef[], n: number) => {
    const out: TargetRef[] = [];
    const rest = pool.slice();
    while (out.length < n && rest.length) out.push(rest.splice(randInt(s, rest.length), 1)[0]!);
    return out;
  };
  const t = e.target;
  if (!t) return [];
  if (isPickTarget(t)) {
    if (!picked) return [];
    if (picked.kind === 'unit') {
      const f = findUnit(s, picked.uid);
      return f && alive(f.unit) ? [picked] : [];
    }
    return [picked];
  }
  switch (t) {
    case 'self': {
      const f = findUnit(s, src.unitUid);
      return f && alive(f.unit) ? [unitRef(f.unit)] : [];
    }
    case 'enemy-hero':
      return [heroRef(op.id)];
    case 'friendly-hero':
      return [heroRef(me.id)];
    case 'all-enemy-units':
      return aliveRefs(op);
    case 'all-friendly-units':
      return aliveRefs(me);
    case 'all-other-friendly-units':
      return aliveRefs(me, src.unitUid);
    case 'all-units':
      return [...aliveRefs(me), ...aliveRefs(op)];
    case 'all-enemy-characters':
      return [...aliveRefs(op), heroRef(op.id)];
    case 'all-friendly-characters':
      return [heroRef(me.id), ...aliveRefs(me)];
    case 'random-enemy-unit':
      return chooseRandom(aliveRefs(op), e.count ?? 1);
    case 'random-enemy-character':
      return chooseRandom([heroRef(op.id), ...aliveRefs(op)], e.count ?? 1);
    case 'random-other-enemy-unit':
      return chooseRandom(aliveRefs(op, picked?.kind === 'unit' ? picked.uid : undefined), e.count ?? 1);
    case 'neighbours': {
      if (!pickedPos) return [];
      const board = s.players[pickedPos.player].board;
      const cur = picked?.kind === 'unit' ? board.findIndex((u) => u.uid === picked.uid) : -1;
      const i = cur >= 0 ? cur : pickedPos.index;
      return [board[i - 1], board[cur >= 0 ? i + 1 : i]]
        .filter((u): u is Unit => !!u && alive(u) && (picked?.kind !== 'unit' || u.uid !== picked.uid))
        .map(unitRef);
    }
    case 'trigger-unit': {
      const f = findUnit(s, src.triggerUnit);
      return f && alive(f.unit) ? [unitRef(f.unit)] : [];
    }
  }
}

function applyEffect(ctx: Ctx, e: Effect, src: Source, targets: TargetRef[]) {
  const s = ctx.s;
  const me = s.players[src.player];
  const amount = e.amount ?? 0;
  const bonus = src.kind === 'spell' || src.kind === 'glyph' ? attunementOf(s, src.player) : 0;
  const units = () =>
    targets
      .map((t) => (t.kind === 'unit' ? findUnit(s, t.uid)?.unit : undefined))
      .filter((u): u is Unit => !!u);
  const sourceUnit = src.kind === 'unit' ? findUnit(s, src.unitUid)?.unit : undefined;
  switch (e.do) {
    case 'damage':
      for (const t of targets) dealDamage(ctx, t, amount + bonus, sourceUnit);
      break;
    case 'heal':
      for (const t of targets) heal(ctx, t, amount + bonus);
      break;
    case 'armor': {
      const pid = targets[0]?.kind === 'hero' ? targets[0].player : src.player;
      s.players[pid].armor += amount;
      ctx.ev.push({ t: 'armor', player: pid, amount });
      break;
    }
    case 'draw':
      drawCards(ctx, src.player, amount || 1);
      break;
    case 'summon':
      for (let i = 0; i < (e.count ?? 1); i++) summon(ctx, src.player, e.token!, src);
      break;
    case 'buff':
      for (const u of units()) {
        const a = e.attack ?? 0;
        const h = e.health ?? 0;
        const dur = e.duration ?? 'permanent';
        if (dur === 'permanent') {
          u.attack += a;
          u.maxHealth += h;
          u.health += h;
        } else if (a) {
          u.mods.push({
            attack: a,
            expires: dur === 'turn' ? 'end-of-turn' : 'start-of',
            player: src.player,
          });
        }
        ctx.ev.push({ t: 'buff', unit: u.uid, attack: a, health: dur === 'permanent' ? h : 0 });
      }
      break;
    case 'giveKeyword':
      for (const u of units()) {
        addKeyword(u, e.keyword!);
        ctx.ev.push({ t: 'buff', unit: u.uid, attack: 0, health: 0 });
      }
      break;
    case 'freeze':
      for (const u of units()) {
        u.frozen = true;
        u.frozenTurn = s.turn;
        ctx.ev.push({ t: 'freeze', unit: u.uid });
      }
      break;
    case 'hush':
      for (const u of units()) hushUnit(ctx, u);
      break;
    case 'bounce':
      for (const u of units()) bounceUnit(ctx, u);
      break;
    case 'destroy':
      for (const u of units()) u.health = 0;
      break;
    case 'transform':
      for (const u of units()) transformUnit(ctx, u, e.token!);
      break;
    case 'addToHand': {
      const id = e.token === 'trigger-card' ? src.triggerCard : e.token;
      if (id && id !== HIDDEN) for (let i = 0; i < (e.count ?? 1); i++) addCardToHand(ctx, src.player, id);
      break;
    }
    case 'costModify':
      me.spellDiscount += amount;
      break;
    case 'counter':
      if (src.counter) src.counter.countered = true;
      break;
    case 'gainMana':
      me.mana += amount;
      ctx.ev.push({ t: 'mana', player: src.player, amount });
      break;
  }
}

function runEffects(ctx: Ctx, effects: Effect[], src: Source, picked?: TargetRef) {
  if (ctx.s.phase === 'over' || !effects.length) return;
  if (ctx.depth >= 64) return;
  ctx.depth++;
  let pickedPos: { player: PlayerId; index: number } | undefined;
  if (picked?.kind === 'unit') {
    const f = findUnit(ctx.s, picked.uid);
    if (f) pickedPos = { player: f.player, index: f.index };
  }
  for (const e of effects) {
    if (isOver(ctx.s)) break;
    if (e.if?.spellsThisTurn && ctx.s.players[src.player].spellsThisTurn < e.if.spellsThisTurn) continue;
    applyEffect(ctx, e, src, resolveTargets(ctx, e, src, picked, pickedPos));
  }
  ctx.depth--;
}

const unitSource = (u: Unit, index?: number): Source => ({
  kind: 'unit',
  player: u.owner,
  cardId: u.cardId,
  unitUid: u.uid,
  unitIndex: index,
});

function checkHeroes(ctx: Ctx) {
  const s = ctx.s;
  if (s.phase === 'over') return;
  const dead0 = s.players[0].health <= 0;
  const dead1 = s.players[1].health <= 0;
  if (!dead0 && !dead1) return;
  s.phase = 'over';
  s.winner = dead0 && dead1 ? 'draw' : dead0 ? 1 : 0;
  ctx.ev.push({ t: 'gameOver', winner: s.winner });
}

/** Remove dead units (simultaneously), then resolve Farewell triggers: active player first, left to right. */
function cleanup(ctx: Ctx) {
  const s = ctx.s;
  for (let guard = 0; guard < 64 && s.phase !== 'over'; guard++) {
    const order: PlayerId[] = [s.active, other(s.active)];
    const dead: { u: Unit; index: number }[] = [];
    for (const pid of order) {
      s.players[pid].board.forEach((u, index) => {
        if (!alive(u)) dead.push({ u, index });
      });
    }
    if (!dead.length) break;
    for (const pid of order) s.players[pid].board = s.players[pid].board.filter(alive);
    for (const { u } of dead) {
      s.players[u.owner].graveyard.push(u.cardId);
      ctx.ev.push({ t: 'death', player: u.owner, unit: u.uid, cardId: u.cardId });
    }
    checkHeroes(ctx);
    for (const { u, index } of dead) {
      if (isOver(s)) break;
      const fw = u.effects.filter((e) => e.on === 'farewell');
      if (fw.length) runEffects(ctx, fw, unitSource(u, index));
      fireGlyphs(ctx, u.owner, 'friendly-unit-faints', { triggerCard: u.cardId });
    }
  }
  checkHeroes(ctx);
}

function fireGlyphs(
  ctx: Ctx,
  owner: PlayerId,
  when: GlyphWhen,
  info: { triggerUnit?: number; triggerCard?: string; counter?: { countered: boolean } },
) {
  const s = ctx.s;
  if (s.phase !== 'main' || owner === s.active) return;
  const p = s.players[owner];
  for (const g of p.glyphs.slice()) {
    if (s.phase !== 'main') return;
    const def = cardDef(ctx, g.cardId);
    if (!def || def.glyph?.when !== when) continue;
    if (when === 'enemy-attacks' || when === 'enemy-unit-played') {
      const f = findUnit(s, info.triggerUnit);
      if (!f || !alive(f.unit) || (when === 'enemy-attacks' && f.unit.frozen)) return;
    }
    p.glyphs = p.glyphs.filter((x) => x.uid !== g.uid);
    p.graveyard.push(g.cardId);
    p.stats.glyphsFired++;
    ctx.ev.push({ t: 'glyph', player: owner, cardId: g.cardId });
    runEffects(ctx, def.effects, { kind: 'glyph', player: owner, cardId: g.cardId, ...info });
    if (info.counter?.countered) return;
  }
}

function runTriggers(ctx: Ctx, pid: PlayerId, on: 'dawn' | 'dusk' | 'spellsong') {
  const p = ctx.s.players[pid];
  for (const u of p.board.slice()) {
    if (ctx.s.phase !== 'main') return;
    if (!alive(u) || !p.board.includes(u)) continue;
    const list = u.effects.filter((e) => e.on === on);
    if (list.length) runEffects(ctx, list, unitSource(u));
  }
}

// ───────────────────────────── turn structure ─────────────────────────────

function startTurn(ctx: Ctx, pid: PlayerId) {
  const s = ctx.s;
  const rules = ctx.db.rules;
  s.turn++;
  s.active = pid;
  const p = s.players[pid];
  p.maxMana = Math.min(rules.maxMana, p.maxMana + 1);
  p.locked = p.lockNext;
  p.lockNext = 0;
  p.mana = Math.max(0, p.maxMana - p.locked);
  p.heroPowerUsed = false;
  p.fusionsThisTurn = 0;
  p.spellsThisTurn = 0;
  p.spellDiscount = 0;
  for (const q of s.players) {
    for (const u of q.board) u.mods = u.mods.filter((m) => !(m.expires === 'start-of' && m.player === pid));
  }
  for (const u of p.board) u.attacksLeft = 1;
  ctx.ev.push({ t: 'turn', player: pid, turn: s.turn });
  if (s.turn > 1 || rules.firstTurnDraw) drawCards(ctx, pid, 1);
  cleanup(ctx);
  runTriggers(ctx, pid, 'dawn');
  cleanup(ctx);
}

function endTurn(ctx: Ctx) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  runTriggers(ctx, pid, 'dusk');
  cleanup(ctx);
  if (s.phase === 'over') return;
  p.hand = p.hand.filter((c) => !c.echo);
  for (const q of s.players)
    for (const u of q.board) u.mods = u.mods.filter((m) => m.expires !== 'end-of-turn');
  for (const u of p.board) if (u.frozen && u.frozenTurn < s.turn) u.frozen = false;
  p.locked = 0;
  if (s.turn >= ctx.db.rules.turnCap * 2) {
    s.phase = 'over';
    s.winner = 'draw';
    ctx.ev.push({ t: 'gameOver', winner: 'draw' });
    return;
  }
  startTurn(ctx, other(pid));
}

// ───────────────────────────── actions ─────────────────────────────

function handCard(ctx: Ctx, p: PlayerState, uid: number) {
  const inst = p.hand.find((c) => c.uid === uid) ?? fail('That card is not in your hand');
  const def = cardDef(ctx, inst.cardId) ?? fail('Unknown card');
  return { inst, def };
}

function removeFromHand(p: PlayerState, uid: number) {
  p.hand = p.hand.filter((c) => c.uid !== uid);
}

function validatePick(
  ctx: Ctx,
  pid: PlayerId,
  effects: Effect[],
  target: TargetRef | undefined,
  kind: SourceKind,
  required: boolean,
): TargetRef | undefined {
  const spec = pickSpecOf(effects);
  if (!spec) return undefined;
  const cands = pickCandidates(ctx.db, ctx.s, pid, spec.target, { kind, filter: spec.filter });
  if (!cands.length) {
    if (required) fail('There is no valid target');
    return undefined;
  }
  if (!target) fail('Choose a target');
  if (!cands.some((c) => sameRef(c, target!))) fail('That is not a valid target');
  return target;
}

function spellEffects(def: CardDef, overcharge?: boolean) {
  if (!overcharge) return def.effects;
  return def.overcharge?.effects ?? fail(`${def.name} has no Overcharge`);
}

function afterSpells(ctx: Ctx, pid: PlayerId, played: { inst: CardInst; def: CardDef }[]) {
  for (let i = 0; i < played.length; i++) {
    runTriggers(ctx, pid, 'spellsong');
    cleanup(ctx);
  }
  if (ctx.s.phase !== 'main') return;
  for (const { inst, def } of played) {
    if (def.echo && !inst.echo) addCardToHand(ctx, pid, def.id, true);
  }
}

function doPlayUnit(ctx: Ctx, act: Extract<Action, { type: 'playUnit' }>) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'unit') fail('That is not a unit');
  if (p.board.length >= ctx.db.rules.boardSize) fail('Your board is full');
  const cost = costOf(ctx.db, inst);
  if (p.mana < cost) fail('Not enough mana');
  const arrive = def.effects.filter((e) => e.on === 'arrive');
  const target = validatePick(ctx, pid, arrive, act.target, 'unit', false);
  p.mana -= cost;
  removeFromHand(p, inst.uid);
  const u = makeUnit(ctx, def, pid);
  const slot = Math.max(0, Math.min(act.slot ?? p.board.length, p.board.length));
  p.board.splice(slot, 0, u);
  p.stats.played.push(def.id);
  ctx.ev.push({ t: 'play', player: pid, cardId: def.id, uid: u.uid });
  runEffects(ctx, arrive, unitSource(u), target);
  cleanup(ctx);
  if (findUnit(s, u.uid)) {
    fireGlyphs(ctx, other(pid), 'enemy-unit-played', { triggerUnit: u.uid, triggerCard: def.id });
    cleanup(ctx);
  }
}

function doCastSpell(ctx: Ctx, act: SpellPlay) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'spell') fail(def.type === 'glyph' ? 'Glyphs are set, not cast' : 'That is not a spell');
  const cost = spellCost(ctx.db, p, inst);
  if (p.mana < cost) fail('Not enough mana');
  const effects = spellEffects(def, act.overcharge);
  const target = validatePick(ctx, pid, effects, act.target, 'spell', true);
  p.mana -= cost;
  p.spellDiscount = 0;
  removeFromHand(p, inst.uid);
  if (act.overcharge) p.lockNext += def.overcharge!.lock;
  p.stats.played.push(def.id);
  ctx.ev.push({ t: 'cast', player: pid, cardId: def.id, overcharge: !!act.overcharge });
  const counter = { countered: false };
  fireGlyphs(ctx, other(pid), 'enemy-spell', { triggerCard: def.id, counter });
  p.graveyard.push(def.id);
  if (counter.countered) {
    ctx.ev.push({ t: 'countered', player: pid, cardId: def.id });
    cleanup(ctx);
    return;
  }
  runEffects(ctx, effects, { kind: 'spell', player: pid, cardId: def.id }, target);
  p.spellsThisTurn++;
  cleanup(ctx);
  afterSpells(ctx, pid, [{ inst, def }]);
}

function doFuse(ctx: Ctx, act: Extract<Action, { type: 'fuse' }>) {
  const s = ctx.s;
  const db = ctx.db;
  const pid = s.active;
  const p = s.players[pid];
  if (p.fusionsThisTurn >= db.rules.fusionsPerTurn) fail('You already fused this turn');
  if (act.a.uid === act.b.uid) fail('Choose two different spells');
  const A = handCard(ctx, p, act.a.uid);
  const B = handCard(ctx, p, act.b.uid);
  for (const { def } of [A, B]) {
    if (def.type !== 'spell') fail('Only spells can be fused');
    if (def.noFuse || def.cost === 0) fail(`${def.name} can't be fused`);
  }
  const cost = fusionCost(db, p, A.inst, B.inst);
  if (p.mana < cost) fail('Not enough mana');
  const effA = spellEffects(A.def, act.a.overcharge);
  const effB = spellEffects(B.def, act.b.overcharge);
  const tA = validatePick(ctx, pid, effA, act.a.target, 'spell', true);
  const tB = validatePick(ctx, pid, effB, act.b.target, 'spell', true);
  const key = reactionKeyFor(A.def.element, B.def.element);
  const reaction = reactionFor(db, key, act.prism) ?? fail('Choose a Prism reaction');
  const tR = validatePick(ctx, pid, reaction.effects, act.reactionTarget, 'reaction', false);

  p.mana -= cost;
  p.spellDiscount = 0;
  removeFromHand(p, A.inst.uid);
  removeFromHand(p, B.inst.uid);
  if (act.a.overcharge) p.lockNext += A.def.overcharge!.lock;
  if (act.b.overcharge) p.lockNext += B.def.overcharge!.lock;
  p.fusionsThisTurn++;
  p.stats.fusions++;
  p.stats.played.push(A.def.id, B.def.id);
  p.graveyard.push(A.def.id, B.def.id);
  ctx.ev.push({ t: 'fusion', player: pid, a: A.def.id, b: B.def.id, reaction: reaction.id });

  const counter = { countered: false };
  fireGlyphs(ctx, other(pid), 'enemy-spell', { triggerCard: A.def.id, counter });
  if (counter.countered) {
    ctx.ev.push({ t: 'countered', player: pid, cardId: A.def.id });
    cleanup(ctx);
    return;
  }
  runEffects(ctx, effA, { kind: 'spell', player: pid, cardId: A.def.id }, tA);
  p.spellsThisTurn++;
  cleanup(ctx);
  if (s.phase !== 'main') return;
  runEffects(ctx, effB, { kind: 'spell', player: pid, cardId: B.def.id }, tB);
  p.spellsThisTurn++;
  cleanup(ctx);
  if (s.phase !== 'main') return;
  ctx.ev.push({ t: 'reaction', player: pid, reaction: reaction.id });
  p.stats.reactions.push(reaction.id);
  runEffects(ctx, reaction.effects, { kind: 'reaction', player: pid }, tR);
  cleanup(ctx);
  afterSpells(ctx, pid, [A, B]);
}

function doInfuse(ctx: Ctx, act: Extract<Action, { type: 'infuse' }>) {
  const s = ctx.s;
  const db = ctx.db;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type === 'unit') fail('Only spells and glyphs can be infused');
  if (p.mana < db.rules.infusionCost) fail('Not enough mana');
  const f = findUnit(s, act.unit);
  if (!f || f.player !== pid || !alive(f.unit)) fail('Choose one of your units');
  const u = f!.unit;
  if (u.infusions.length >= db.rules.maxInfusions) fail('That unit cannot hold more infusions');
  let reaction: ReactionDef | null = null;
  let tR: TargetRef | undefined;
  const ascends = !u.ascended && u.infusions.length === 1;
  if (ascends) {
    reaction =
      reactionFor(db, reactionKeyFor(u.infusions[0]!, def.element), act.prism) ??
      fail('Choose a Prism reaction');
    tR = validatePick(ctx, pid, reaction.effects, act.reactionTarget, 'reaction', false);
  }
  p.mana -= db.rules.infusionCost;
  removeFromHand(p, inst.uid);
  p.graveyard.push(def.id);
  const trait = db.elements.elements[def.element].infusion;
  u.attack += trait.attack;
  u.maxHealth += trait.health;
  u.health += trait.health;
  for (const k of trait.keywords) addKeyword(u, k);
  u.attunement += trait.attunement;
  u.infusions.push(def.element);
  p.stats.infusions++;
  ctx.ev.push({ t: 'infuse', player: pid, cardId: def.id, unit: u.uid, element: def.element });
  if (ascends && reaction) {
    u.ascended = true;
    p.stats.ascensions++;
    p.stats.reactions.push(reaction.id);
    ctx.ev.push({ t: 'ascend', player: pid, unit: u.uid, reaction: reaction.id });
    runEffects(ctx, reaction.effects, { kind: 'reaction', player: pid, unitUid: u.uid }, tR);
  }
  cleanup(ctx);
}

function doSetGlyph(ctx: Ctx, act: Extract<Action, { type: 'setGlyph' }>) {
  const s = ctx.s;
  const pid = s.active;
  const p = s.players[pid];
  const { inst, def } = handCard(ctx, p, act.uid);
  if (def.type !== 'glyph') fail('That is not a glyph');
  if (p.glyphs.length >= ctx.db.rules.maxGlyphs) fail('You already have the maximum number of glyphs');
  if (p.glyphs.some((g) => g.cardId === def.id)) fail('That glyph is already set');
  const cost = costOf(ctx.db, inst);
  if (p.mana < cost) fail('Not enough mana');
  p.mana -= cost;
  removeFromHand(p, inst.uid);
  p.glyphs.push({ uid: inst.uid, cardId: def.id, setTurn: s.turn });
  p.stats.played.push(def.id);
  ctx.ev.push({ t: 'glyphSet', player: pid });
}

function doHeroPower(ctx: Ctx, act: Extract<Action, { type: 'heroPower' }>) {
  const s = ctx.s;
  const db = ctx.db;
  const pid = s.active;
  const p = s.players[pid];
  const hero = db.heroes.get(p.heroId) ?? fail('Unknown hero');
  if (p.heroPowerUsed) fail('Hero power already used this turn');
  if (p.mana < db.rules.heroPowerCost) fail('Not enough mana');
  if (hero.power.effects.some((e) => e.do === 'summon') && p.board.length >= db.rules.boardSize) {
    fail('Your board is full');
  }
  const target = validatePick(ctx, pid, hero.power.effects, act.target, 'power', true);
  p.mana -= db.rules.heroPowerCost;
  p.heroPowerUsed = true;
  p.stats.heroPowers++;
  ctx.ev.push({ t: 'power', player: pid, heroId: hero.id });
  runEffects(ctx, hero.power.effects, { kind: 'power', player: pid }, target);
  cleanup(ctx);
}

function doAttack(ctx: Ctx, act: Extract<Action, { type: 'attack' }>) {
  const s = ctx.s;
  const pid = s.active;
  const f = findUnit(s, act.attacker);
  if (!f || f.player !== pid) fail('Choose one of your units to attack with');
  const u = f!.unit;
  if (!canAttack(s, u)) fail(u.frozen ? 'That unit is frozen' : 'That unit cannot attack right now');
  if (!attackTargets(s, u).some((t) => sameRef(t, act.target))) {
    fail(
      s.players[other(pid)].board.some((x) => has(x, 'guardian'))
        ? 'You must attack a Guardian first'
        : 'Invalid target',
    );
  }
  u.attacksLeft--;
  ctx.ev.push({ t: 'attack', player: pid, attacker: u.uid, target: act.target });
  fireGlyphs(ctx, other(pid), 'enemy-attacks', { triggerUnit: u.uid, triggerCard: u.cardId });
  cleanup(ctx);
  if (s.phase !== 'main') return;
  const a = findUnit(s, u.uid);
  if (!a || a.unit.frozen) return; // attack cancelled
  const attacker = a.unit;
  if (act.target.kind === 'hero') {
    dealDamage(ctx, act.target, atk(attacker), attacker);
  } else {
    const d = findUnit(s, act.target.uid);
    if (!d) return;
    const defender = d.unit;
    const dmgToDefender = atk(attacker);
    const dmgToAttacker = atk(defender);
    dealDamage(ctx, unitRef(defender), dmgToDefender, attacker);
    dealDamage(ctx, unitRef(attacker), dmgToAttacker, defender);
  }
  cleanup(ctx);
}

function doMulligan(ctx: Ctx, act: Extract<Action, { type: 'mulligan' }>) {
  const s = ctx.s;
  const p = s.players[act.player];
  if (p.mulliganed) fail('Already mulliganed');
  const replace = new Set(act.replace);
  const back = p.hand.filter((c) => replace.has(c.uid));
  p.hand = p.hand.filter((c) => !replace.has(c.uid));
  for (let i = 0; i < back.length; i++) {
    const c = p.deck.shift();
    if (c) p.hand.push(c);
  }
  p.deck.push(...back);
  shuffle(s, p.deck);
  p.mulliganed = true;
  ctx.ev.push({ t: 'mulligan', player: act.player, count: back.length });
  if (s.players[0].mulliganed && s.players[1].mulliganed) {
    s.phase = 'main';
    addCardToHand(ctx, other(s.firstPlayer), ctx.db.rules.secondPlayerBonusCard);
    startTurn(ctx, s.firstPlayer);
  }
}

// ───────────────────────────── public API ─────────────────────────────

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
      fusionsThisTurn: 0,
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

export function applyAction(db: ContentDB, state: GameState, action: Action): ApplyResult {
  const s = cloneState(state);
  const ctx: Ctx = { db, s, ev: [], depth: 0 };
  try {
    if (s.phase === 'over') fail('The game is over');
    if (action.type === 'concede') {
      s.phase = 'over';
      s.winner = other(action.player);
      ctx.ev.push({ t: 'gameOver', winner: s.winner });
      return { state: s, events: ctx.ev };
    }
    if (s.phase === 'mulligan') {
      if (action.type !== 'mulligan') fail('Choose your mulligan first');
      doMulligan(ctx, action as Extract<Action, { type: 'mulligan' }>);
      return { state: s, events: ctx.ev };
    }
    switch (action.type) {
      case 'mulligan':
        fail('The mulligan is over');
        break;
      case 'playUnit':
        doPlayUnit(ctx, action);
        break;
      case 'castSpell':
        doCastSpell(ctx, action);
        break;
      case 'fuse':
        doFuse(ctx, action);
        break;
      case 'infuse':
        doInfuse(ctx, action);
        break;
      case 'setGlyph':
        doSetGlyph(ctx, action);
        break;
      case 'heroPower':
        doHeroPower(ctx, action);
        break;
      case 'attack':
        doAttack(ctx, action);
        break;
      case 'endTurn':
        endTurn(ctx);
        break;
    }
    return { state: s, events: ctx.ev };
  } catch (e) {
    if (e instanceof RuleError) return { state, events: [], error: e.message };
    throw e;
  }
}

/** What `pid` is allowed to know: opponent hand, both decks and opponent glyphs are HIDDEN. */
export function viewFor(s: GameState, pid: PlayerId): GameState {
  const v = cloneState(s);
  const op = v.players[other(pid)];
  op.hand = op.hand.map((c) => ({ uid: c.uid, cardId: HIDDEN }));
  op.glyphs = op.glyphs.map((g) => ({ ...g, cardId: HIDDEN }));
  for (const p of v.players) p.deck = p.deck.map((c) => ({ uid: c.uid, cardId: HIDDEN }));
  v.rng = Math.imul(s.rng ^ 0x9e3779b9, 2654435761) >>> 0 || 7;
  v.hidden = pid;
  return v;
}

/** Convenience wrapper binding a content DB. */
export function makeEngine(db: ContentDB) {
  return {
    db,
    newGame: (cfg: GameConfig) => newGame(db, cfg),
    apply: (s: GameState, a: Action) => applyAction(db, s, a),
    view: viewFor,
  };
}
export type Engine = ReturnType<typeof makeEngine>;
