import type { Difficulty } from '../../ai';
import { type ArenaRun, chooseHero, newRun, nextOpponent, pickCard, recordResult } from '../../modes/arena';
import { loadParsed, save } from '../storage';
import { db, freshSeed } from './constants';
import { ArenaBestSchema, ArenaRunSchema } from './savedSchemas';
import type { DeckChoice, Slice } from './types';

const RUN_KEY = 'spellfuse.arena.v1';
const BEST_KEY = 'spellfuse.arenaBest.v1';

export interface ArenaSlice {
  arena: ArenaRun | null;
  arenaBest: number;
  arenaStart: (difficulty: Difficulty) => void;
  arenaChooseHero: (index: number) => void;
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
    arena: loadParsed(RUN_KEY, ArenaRunSchema),
    arenaBest: loadParsed(BEST_KEY, ArenaBestSchema)?.best ?? 0,

    arenaStart: (difficulty) => update(newRun(db, difficulty, freshSeed())),

    arenaChooseHero: (index) => {
      const run = get().arena;
      if (run) {
        update(chooseHero(db, run, index));
      }
    },

    arenaPick: (cardId) => {
      const run = get().arena;
      if (run) {
        update(pickCard(db, run, cardId));
      }
    },

    arenaPlay: () => {
      const run = get().arena;
      if (!run?.hero || run.status !== 'ready') {
        return;
      }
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
      if (!run) {
        return;
      }
      const updated = recordResult(run, { opponentHero: opponent.heroId, opponentName: opponent.name, won });
      save(RUN_KEY, updated);
      const best = Math.max(get().arenaBest, updated.wins);
      save(BEST_KEY, { best });
      set({ arena: updated, arenaBest: best });
    },
  };
};
