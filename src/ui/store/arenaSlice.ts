import type { Difficulty } from '../../ai';
import { type ArenaRun, chooseHero, newRun, nextOpponent, pickCard, recordResult } from '../../modes/arena';
import { load, loadRaw, save } from '../storage';
import { db } from './constants';
import type { DeckChoice, Slice } from './types';

const RUN_KEY = 'spellfuse.arena.v1';
const BEST_KEY = 'spellfuse.arenaBest.v1';

export interface ArenaSlice {
  arena: ArenaRun | null;
  arenaBest: number;
  arenaStart: (d: Difficulty) => void;
  arenaChooseHero: (i: number) => void;
  arenaPick: (cardId: string) => void;
  arenaPlay: () => void;
  arenaAbandon: () => void;
  arenaRecordResult: (opponent: DeckChoice, won: boolean) => void;
}

const heroName = (id: string) => db.heroes.get(id)?.name ?? id;

export const createArenaSlice: Slice<ArenaSlice> = (set, get) => {
  /** Save and show a new run state. */
  const update = (run: ArenaRun | null) => {
    save(RUN_KEY, run);
    set({ arena: run });
  };
  return {
    arena: loadRaw<ArenaRun>(RUN_KEY),
    arenaBest: load(BEST_KEY, { best: 0 }).best,

    arenaStart: (difficulty) => update(newRun(db, difficulty, (Date.now() ^ (Math.random() * 1e9)) >>> 0)),

    arenaChooseHero: (i) => {
      const run = get().arena;
      if (run) update(chooseHero(db, run, i));
    },

    arenaPick: (cardId) => {
      const run = get().arena;
      if (run) update(pickCard(db, run, cardId));
    },

    arenaPlay: () => {
      const run = get().arena;
      if (!run?.hero || run.status !== 'ready') return;
      const opp = nextOpponent(db, run);
      get().startBattle({
        mode: 'arena',
        difficulty: opp.difficulty,
        player: { ...run.hero, cards: run.picks, name: heroName(run.hero.heroId) },
        opponent: {
          heroId: opp.heroId,
          secondary: opp.secondary,
          cards: opp.cards,
          name: heroName(opp.heroId),
        },
      });
    },

    arenaAbandon: () => update(null),

    arenaRecordResult: (opponent, won) => {
      const run = get().arena;
      if (!run) return;
      const updated = recordResult(run, opponent.heroId, opponent.name, won);
      save(RUN_KEY, updated);
      const best = Math.max(get().arenaBest, updated.wins);
      save(BEST_KEY, { best });
      set({ arena: updated, arenaBest: best });
    },
  };
};
