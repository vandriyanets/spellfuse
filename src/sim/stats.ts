import type { AIConfig } from '../ai';
import type { ContentDB } from '../content/db';
import type { SecondaryElement } from '../content/schema';
import type { PlayerId } from '../engine/types';
import type { GameResult } from './runGame';

/** A deck taking part in a simulation. */
export interface Entry {
  label: string;
  hero: string;
  secondary: SecondaryElement;
  cards: string[];
}

export interface Tally {
  games: number;
  wins: number;
}
export const tally = (): Tally => ({ games: 0, wins: 0 });
export const pct = (t: Tally) => (t.games ? (100 * t.wins) / t.games : 0);

const bump = <K>(map: Map<K, Tally>, key: K, won: number) => {
  const t = map.get(key) ?? tally();
  t.games++;
  t.wins += won;
  map.set(key, t);
};

/** Aggregates AI-vs-AI results for the balance report. */
export class SimStats {
  readonly decks = new Map<string, Tally>();
  readonly matchups = new Map<string, Tally>();
  readonly cardPlayed = new Map<string, Tally>();
  /** card -> deck label -> tally, to compare a card with the deck it was played from. */
  readonly cardByDeck = new Map<string, Map<string, Tally>>();
  readonly reactions = new Map<string, number>();
  readonly ladder = new Map<string, Tally>();
  readonly firstPlayer = tally();
  games = 0;
  draws = 0;
  capped = 0;
  turns = 0;
  fusionGames = 0;
  fusions = 0;
  infusions = 0;
  ascensions = 0;
  glyphs = 0;
  illegal = 0;

  constructor(private readonly db: ContentDB) {}

  record(r: GameResult, entries: [Entry, Entry], ais: [AIConfig, AIConfig]) {
    const s = r.state;
    this.games++;
    this.illegal += r.illegal;
    this.turns += s.turn / 2;
    if (s.winner === 'draw' || s.winner === null) {
      this.draws++;
      if (s.turn >= this.db.rules.turnCap * 2) this.capped++;
    }
    for (const pid of [0, 1] as PlayerId[]) {
      const e = entries[pid];
      const won = s.winner === pid ? 1 : 0;
      bump(this.decks, e.label, won);
      bump(this.matchups, `${e.label} vs ${entries[1 - pid]!.label}`, won);
      const p = s.players[pid];
      for (const id of new Set(p.stats.played)) {
        bump(this.cardPlayed, id, won);
        const byDeck = this.cardByDeck.get(id) ?? new Map<string, Tally>();
        bump(byDeck, e.label, won);
        this.cardByDeck.set(id, byDeck);
      }
      this.fusions += p.stats.fusions;
      this.infusions += p.stats.infusions;
      this.ascensions += p.stats.ascensions;
      this.glyphs += p.stats.glyphsFired;
      for (const rx of p.stats.reactions) this.reactions.set(rx, (this.reactions.get(rx) ?? 0) + 1);
      if (ais[0].difficulty !== ais[1].difficulty) {
        bump(this.ladder, `${ais[pid].difficulty} vs ${ais[1 - pid]!.difficulty}`, won);
      }
    }
    if (s.players[0].stats.fusions + s.players[1].stats.fusions > 0) this.fusionGames++;
    if (s.winner === 0 || s.winner === 1) {
      this.firstPlayer.games++;
      if (s.winner === s.firstPlayer) this.firstPlayer.wins++;
    }
  }

  /**
   * Win % when played minus the win % of the decks it was played from (removes deck-strength bias).
   * With `vsHalf`, compare against 50% instead (arena decks are all different).
   */
  impact(id: string, vsHalf: boolean) {
    let n = 0;
    let diff = 0;
    for (const [label, t] of this.cardByDeck.get(id) ?? []) {
      const base = this.decks.get(label);
      n += t.games;
      diff += !base || vsHalf ? t.wins - t.games * 0.5 : t.wins - (t.games * base.wins) / base.games;
    }
    return n ? (100 * diff) / n : 0;
  }
}
