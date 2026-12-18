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
const unitTarget = (uid: number) => ({ kind: 'unit', uid }) as const;
const firstCue = (events: GameEvent[], human: 0 | 1 = 0) => cues(events, human)[0]?.cue;

describe('sound files', () => {
  it('has a file for every variant of every sound, and nothing else', () => {
    const expected = CUE_IDS.flatMap((id) =>
      Array.from({ length: CUES[id].variants }, (_, variant) => cueFile(id, variant)),
    );
    for (const file of expected) {
      expect(existsSync(`public/${file}`), file).toBe(true);
    }
    const extra = readdirSync('public/sfx').filter(
      (file) => file.endsWith('.m4a') && !expected.includes(`sfx/${file}`),
    );
    expect(extra).toEqual([]);
  });

  it('lists one source per variant', () => {
    for (const id of CUE_IDS) {
      if (id in SYNTH_SOURCES) {
        expect(CUES[id].variants, id).toBe(1);
      } else {
        const source = Object.entries(SFX_SOURCES).find(([sourceId]) => sourceId === id)?.[1];
        expect(source?.files.length, id).toBe(CUES[id].variants);
      }
    }
  });

  it('renders the synthesized sounds cleanly', () => {
    for (const [id, render] of Object.entries(SYNTH_SOURCES)) {
      const samples = render();
      expect(samples.length, id).toBeGreaterThan(44100);
      expect(samples.every(Number.isFinite), id).toBe(true);
    }
  });
});

describe('music', () => {
  it('has a file for every track, and nothing else', () => {
    for (const track of TRACKS) {
      expect(existsSync(`public/${trackFile(track)}`), track).toBe(true);
    }
    const extra = readdirSync('public/music').filter(
      (file) => file.endsWith('.mp3') && !TRACKS.some((track) => trackFile(track) === `music/${file}`),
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
    const calls = cues([
      { type: 'attack', player: 0, attacker: 1, target: unitTarget(2) },
      { type: 'damage', target: unitTarget(2), amount: 3 },
      { type: 'damage', target: unitTarget(1), amount: 2 },
      { type: 'death', player: 1, unit: 2, cardId: 'earth-badger-cub' },
    ]);
    expect(calls.map((call) => call.cue)).toEqual(['attack', 'hit', 'hit', 'faint']);
    const [, firstHit, secondHit, faint] = calls.map((call) => call.delayMs);
    expect(firstHit).toBeGreaterThan(0);
    expect(secondHit).toBeGreaterThan(firstHit ?? 0);
    expect(faint).toBeGreaterThan(secondHit ?? 0);
  });

  it('caps an area spell to a few hits', () => {
    const hits = Array.from(
      { length: 6 },
      (_, index): GameEvent => ({ type: 'damage', target: unitTarget(index + 1), amount: 1 }),
    );
    expect(cues(hits).filter((call) => call.cue === 'hit')).toHaveLength(3);
  });

  it('tints spells, Reactions, infusions and hero powers with their element', () => {
    const calls = cues([
      { type: 'cast', player: 0, cardId: 'water-frost-nip', overcharge: false },
      { type: 'reaction', player: 0, reaction: 'magma' },
      { type: 'infuse', player: 0, cardId: 'air-squall', unit: 3, element: 'air' },
      { type: 'power', player: 0, heroId: 'hero-nature' },
    ]);
    expect(calls.map((call) => [call.cue, call.element])).toEqual([
      ['spell.cast', 'water'],
      ['reaction', 'fire'],
      ['infuse', 'air'],
      ['power', 'nature'],
    ]);
  });

  it('knows whose turn it is and who won', () => {
    expect(firstCue([{ type: 'turn', player: 1, turn: 2 }])).toBe('turn.theirs');
    expect(firstCue([{ type: 'turn', player: 0, turn: 3 }])).toBe('turn.mine');
    expect(firstCue([{ type: 'gameOver', winner: 0 }])).toBe('win');
    expect(firstCue([{ type: 'gameOver', winner: 0 }], 1)).toBe('lose');
    expect(firstCue([{ type: 'gameOver', winner: 'draw' }])).toBe('tie');
  });

  it('gives weapons their own sounds and stays quiet for quiet events', () => {
    const calls = cues([
      { type: 'equip', player: 0, cardId: 'nature-briar-dagger', fromHand: true },
      { type: 'heroAttack', player: 0, target: { kind: 'hero', player: 1 } },
      { type: 'damage', target: { kind: 'hero', player: 1 }, amount: 2 },
      { type: 'weaponBreak', player: 0, cardId: 'nature-briar-dagger' },
      { type: 'mulligan', player: 0, count: 0 },
    ]);
    expect(calls.map((call) => call.cue)).toEqual(['equip', 'swing', 'hit.hero', 'weapon.break']);
  });
});
