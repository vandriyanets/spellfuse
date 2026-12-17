import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SFX_SOURCES, SYNTH_SOURCES } from '../../scripts/sfx-sources';
import { getDB } from '../content/db';
import type { GameEvent } from '../engine/types';
import { CUE_IDS, CUES, cueFile } from './cues';
import { gameCues } from './gameCues';
import { shuffleBag, TRACKS, trackFile } from './music';

const db = getDB();
const cues = (events: GameEvent[], human: 0 | 1 = 0) => gameCues(db, events, human);
const U = (uid: number) => ({ kind: 'unit', uid }) as const;

describe('sound files', () => {
  it('has a file for every variant of every sound, and nothing else', () => {
    const expected = CUE_IDS.flatMap((id) =>
      Array.from({ length: CUES[id].variants }, (_, i) => cueFile(id, i)),
    );
    for (const f of expected) expect(existsSync(`public/${f}`), f).toBe(true);
    const extra = readdirSync('public/sfx').filter(
      (f) => f.endsWith('.m4a') && !expected.includes(`sfx/${f}`),
    );
    expect(extra).toEqual([]);
  });

  it('lists one source per variant', () => {
    for (const id of CUE_IDS) {
      if (id in SYNTH_SOURCES) expect(CUES[id].variants, id).toBe(1);
      else expect(SFX_SOURCES[id as keyof typeof SFX_SOURCES].files.length, id).toBe(CUES[id].variants);
    }
  });

  it('renders the synthesized sounds cleanly', () => {
    for (const [id, render] of Object.entries(SYNTH_SOURCES)) {
      const d = render();
      expect(d.length, id).toBeGreaterThan(44100);
      expect(d.every(Number.isFinite), id).toBe(true);
    }
  });
});

describe('music', () => {
  it('has a file for every track, and nothing else', () => {
    for (const t of TRACKS) expect(existsSync(`public/${trackFile(t)}`), t).toBe(true);
    const extra = readdirSync('public/music').filter(
      (f) => f.endsWith('.mp3') && !TRACKS.some((t) => trackFile(t) === `music/${f}`),
    );
    expect(extra).toEqual([]);
  });

  it('plays every track once per round and never the same one twice in a row', () => {
    let last: string | undefined;
    for (let round = 0; round < 50; round++) {
      const bag = shuffleBag(TRACKS, last);
      expect([...bag].sort()).toEqual([...TRACKS].sort());
      expect(bag[0]).not.toBe(last);
      last = bag.at(-1);
    }
  });
});

describe('gameCues', () => {
  it('plays a swing, then the hit and the faint a beat later', () => {
    const out = cues([
      { t: 'attack', player: 0, attacker: 1, target: U(2) },
      { t: 'damage', target: U(2), amount: 3 },
      { t: 'damage', target: U(1), amount: 2 },
      { t: 'death', player: 1, unit: 2, cardId: 'earth-badger-cub' },
    ]);
    expect(out.map((c) => c.cue)).toEqual(['attack', 'hit', 'hit', 'faint']);
    expect(out[1]!.delayMs).toBeGreaterThan(0);
    expect(out[2]!.delayMs).toBeGreaterThan(out[1]!.delayMs);
    expect(out[3]!.delayMs).toBeGreaterThan(out[2]!.delayMs);
  });

  it('caps an area spell to a few hits', () => {
    const hits = Array.from(
      { length: 6 },
      (_, i): GameEvent => ({ t: 'damage', target: U(i + 1), amount: 1 }),
    );
    expect(cues(hits).filter((c) => c.cue === 'hit')).toHaveLength(3);
  });

  it('tints spells, Reactions, infusions and hero powers with their element', () => {
    const out = cues([
      { t: 'cast', player: 0, cardId: 'water-frost-nip', overcharge: false },
      { t: 'reaction', player: 0, reaction: 'magma' },
      { t: 'infuse', player: 0, cardId: 'air-squall', unit: 3, element: 'air' },
      { t: 'power', player: 0, heroId: 'hero-nature' },
    ]);
    expect(out.map((c) => [c.cue, c.element])).toEqual([
      ['spell.cast', 'water'],
      ['reaction', 'fire'],
      ['infuse', 'air'],
      ['power', 'nature'],
    ]);
  });

  it('knows whose turn it is and who won', () => {
    expect(cues([{ t: 'turn', player: 1, turn: 2 }])[0]!.cue).toBe('turn.theirs');
    expect(cues([{ t: 'turn', player: 0, turn: 3 }])[0]!.cue).toBe('turn.mine');
    expect(cues([{ t: 'gameOver', winner: 0 }])[0]!.cue).toBe('win');
    expect(cues([{ t: 'gameOver', winner: 0 }], 1)[0]!.cue).toBe('lose');
    expect(cues([{ t: 'gameOver', winner: 'draw' }])[0]!.cue).toBe('tie');
  });

  it('gives weapons their own sounds and stays quiet for quiet events', () => {
    const out = cues([
      { t: 'equip', player: 0, cardId: 'nature-briar-dagger', fromHand: true },
      { t: 'heroAttack', player: 0, target: { kind: 'hero', player: 1 } },
      { t: 'damage', target: { kind: 'hero', player: 1 }, amount: 2 },
      { t: 'weaponBreak', player: 0, cardId: 'nature-briar-dagger' },
      { t: 'mulligan', player: 0, count: 0 },
    ]);
    expect(out.map((c) => c.cue)).toEqual(['equip', 'swing', 'hit.hero', 'weapon.break']);
  });
});
