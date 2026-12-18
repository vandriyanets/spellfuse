import type { AIConfig } from '../ai';
import type { ContentDB } from '../content/db';
import type { SecondaryElement } from '../content/schema';
import { lastTurn, turnsPerPlayer } from '../engine';
import { type GameState, other, PLAYER_IDS, type PlayerId } from '../engine/types';
import { EVEN_WIN_SHARE, PERCENT } from './reportTargets';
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
export const pct = (counted: Tally): number => (counted.games ? (PERCENT * counted.wins) / counted.games : 0);

const bump = <Key>(tallies: Map<Key, Tally>, key: Key, won: number): void => {
  const counted = tallies.get(key) ?? tally();
  counted.games++;
  counted.wins += won;
  tallies.set(key, counted);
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
  private readonly db: ContentDB;

  constructor(db: ContentDB) {
    this.db = db;
  }

  record(result: GameResult, entries: [Entry, Entry], ais: [AIConfig, AIConfig]): void {
    const state = result.state;
    this.games++;
    this.illegal += result.illegal;
    this.turns += turnsPerPlayer(state.turn);
    if (state.winner === 'draw' || state.winner === null) {
      this.draws++;
      if (state.turn >= lastTurn(this.db.rules)) {
        this.capped++;
      }
    }
    for (const pid of PLAYER_IDS) {
      this.recordSide(state, pid, entries, ais);
    }
    if (state.players[0].stats.fusions + state.players[1].stats.fusions > 0) {
      this.fusionGames++;
    }
    if (state.winner === 0 || state.winner === 1) {
      this.firstPlayer.games++;
      if (state.winner === state.firstPlayer) {
        this.firstPlayer.wins++;
      }
    }
  }

  private recordSide(
    state: GameState,
    pid: PlayerId,
    entries: [Entry, Entry],
    ais: [AIConfig, AIConfig],
  ): void {
    const entry = entries[pid];
    const won = state.winner === pid ? 1 : 0;
    bump(this.decks, entry.label, won);
    bump(this.matchups, `${entry.label} vs ${entries[other(pid)].label}`, won);
    const stats = state.players[pid].stats;
    for (const cardId of new Set(stats.played)) {
      bump(this.cardPlayed, cardId, won);
      const byDeck = this.cardByDeck.get(cardId) ?? new Map<string, Tally>();
      bump(byDeck, entry.label, won);
      this.cardByDeck.set(cardId, byDeck);
    }
    this.fusions += stats.fusions;
    this.infusions += stats.infusions;
    this.ascensions += stats.ascensions;
    this.glyphs += stats.glyphsFired;
    for (const reaction of stats.reactions) {
      this.reactions.set(reaction, (this.reactions.get(reaction) ?? 0) + 1);
    }
    if (ais[0].difficulty !== ais[1].difficulty) {
      bump(this.ladder, `${ais[pid].difficulty} vs ${ais[other(pid)].difficulty}`, won);
    }
  }

  /**
   * Win % when played minus the win % of the decks it was played from (removes deck-strength bias).
   * With `vsHalf`, compare against 50% instead (arena decks are all different).
   */
  impact(cardId: string, { vsHalf }: { vsHalf: boolean }): number {
    let games = 0;
    let difference = 0;
    for (const [label, counted] of this.cardByDeck.get(cardId) ?? []) {
      const deck = this.decks.get(label);
      games += counted.games;
      difference +=
        !deck || vsHalf
          ? counted.wins - counted.games * EVEN_WIN_SHARE
          : counted.wins - (counted.games * deck.wins) / deck.games;
    }
    return games ? (PERCENT * difference) / games : 0;
  }
}
