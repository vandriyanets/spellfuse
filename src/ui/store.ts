import { create } from 'zustand';
import { type AIConfig, aiMulligan, type Difficulty } from '../ai/ai';
import { getDB } from '../content/db';
import type { CoreElement } from '../content/schema';
import { applyAction, newGame, viewFor } from '../engine/engine';
import type { Action, GameEvent, GameState, PlayerId, TargetRef } from '../engine/types';
import { i18n, tu } from '../i18n/core';
import {
  type ArenaRun,
  chooseHero,
  newRun,
  nextOpponent,
  type Opponent,
  pickCard,
  recordResult,
} from '../modes/arena';
import { requestAIAction } from './aiClient';
import { applyCardLocale } from './cardLocale';
import { assign, type Draft, nextStep, toAction } from './drafts';
import { describeEvent } from './log';
import { load, loadRaw, save } from './storage';

export const db = getDB();
export const HUMAN: PlayerId = 0;
export const AI: PlayerId = 1;

export type Screen = 'menu' | 'quick' | 'battle' | 'arena' | 'library' | 'settings' | 'howto';

export interface Settings {
  language: string;
  aiSpeed: 'slow' | 'normal' | 'fast';
  theme: 'system' | 'light' | 'dark';
  reducedMotion: 'system' | 'on' | 'off';
}

const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  aiSpeed: 'normal',
  theme: 'system',
  reducedMotion: 'system',
};
const AI_DELAY = { slow: 1100, normal: 700, fast: 300 };

export interface DeckChoice {
  heroId: string;
  secondary: CoreElement;
  cards: string[];
  name: string;
}

export interface BattleConfig {
  mode: 'quick' | 'arena';
  player: DeckChoice;
  opponent: DeckChoice;
  difficulty: Difficulty;
}

export interface Floater {
  id: number;
  ref: TargetRef;
  text: string;
  kind: 'damage' | 'heal' | 'status' | 'armor';
}

export interface Banner {
  id: number;
  title: string;
  subtitle?: string;
  element?: string;
}

export interface LogEntry {
  id: number;
  text: string;
  player?: PlayerId;
}

export interface Battle {
  id: number;
  config: BattleConfig;
  game: GameState;
  log: LogEntry[];
  aiThinking: boolean;
  result?: 'win' | 'loss' | 'draw';
}

interface State {
  screen: Screen;
  settings: Settings;
  battle: Battle | null;
  draft: Draft | null;
  selected: number | null;
  floaters: Floater[];
  banner: Banner | null;
  lunge: number | null;
  toast: string | null;
  arena: ArenaRun | null;
  arenaBest: number;

  go: (s: Screen) => void;
  setSettings: (p: Partial<Settings>) => void;
  startBattle: (cfg: BattleConfig) => void;
  mulligan: (replace: number[]) => void;
  dispatch: (a: Action) => boolean;
  selectCard: (uid: number | null) => void;
  beginDraft: (d: Draft) => void;
  fillDraft: (field: string, value: unknown) => void;
  updateDraft: (d: Draft) => void;
  cancelDraft: () => void;
  concede: () => void;
  leaveBattle: () => void;
  showToast: (text: string) => void;
  // arena
  arenaStart: (d: Difficulty) => void;
  arenaChooseHero: (i: number) => void;
  arenaPick: (cardId: string) => void;
  arenaPlay: () => void;
  arenaAbandon: () => void;
}

let uid = 1;
const nid = () => uid++;
let battleSeq = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const reducedMotion = (s: Settings) =>
  s.reducedMotion === 'on' ||
  (s.reducedMotion === 'system' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export const useStore = create<State>()((set, get) => {
  /** Turn engine events into log lines, floating numbers and banners. */
  function present(events: GameEvent[]) {
    const b = get().battle;
    if (!b) return;
    const floaters: Floater[] = [];
    const log: LogEntry[] = [];
    let banner: Banner | null = null;
    let lunge: number | null = null;
    for (const e of events) {
      const text = describeEvent(db, b.game, e, HUMAN);
      if (text) log.push({ id: nid(), text, player: 'player' in e ? e.player : undefined });
      switch (e.t) {
        case 'damage':
          floaters.push({ id: nid(), ref: e.target, text: `-${e.amount}`, kind: 'damage' });
          break;
        case 'heal':
          floaters.push({ id: nid(), ref: e.target, text: `+${e.amount}`, kind: 'heal' });
          break;
        case 'armor':
          floaters.push({
            id: nid(),
            ref: { kind: 'hero', player: e.player },
            text: `+${e.amount}🛡`,
            kind: 'armor',
          });
          break;
        case 'barrier':
          floaters.push({
            id: nid(),
            ref: { kind: 'unit', uid: e.unit },
            text: tu('float.blocked'),
            kind: 'status',
          });
          break;
        case 'freeze':
          floaters.push({
            id: nid(),
            ref: { kind: 'unit', uid: e.unit },
            text: tu('float.frozen'),
            kind: 'status',
          });
          break;
        case 'hush':
          floaters.push({
            id: nid(),
            ref: { kind: 'unit', uid: e.unit },
            text: tu('float.hushed'),
            kind: 'status',
          });
          break;
        case 'attack':
          lunge = e.attacker;
          break;
        case 'fusion': {
          const r = Object.values(db.elements.reactions).find((x) => x.id === e.reaction);
          banner = {
            id: nid(),
            title: tu('banner.fusion', { reaction: r?.name ?? e.reaction }),
            subtitle: `${db.cards.get(e.a)?.name} + ${db.cards.get(e.b)?.name}`,
            element: db.cards.get(e.a)?.element,
          };
          break;
        }
        case 'ascend': {
          const r = Object.values(db.elements.reactions).find((x) => x.id === e.reaction);
          banner = { id: nid(), title: tu('banner.ascend'), subtitle: r?.name, element: 'arcane' };
          break;
        }
        case 'glyph':
          banner = {
            id: nid(),
            title: tu('banner.glyph'),
            subtitle: db.cards.get(e.cardId)?.name,
            element: db.cards.get(e.cardId)?.element,
          };
          break;
        case 'countered':
          banner = { id: nid(), title: tu('banner.countered'), element: 'water' };
          break;
      }
    }
    set((st) => ({
      floaters: [...st.floaters, ...floaters],
      banner: banner ?? st.banner,
      lunge: lunge ?? st.lunge,
      battle: st.battle ? { ...st.battle, log: [...st.battle.log, ...log].slice(-120) } : st.battle,
    }));
    if (floaters.length) {
      const ids = new Set(floaters.map((f) => f.id));
      setTimeout(() => set((st) => ({ floaters: st.floaters.filter((f) => !ids.has(f.id)) })), 1400);
    }
    if (banner) {
      const id = banner.id;
      setTimeout(() => set((st) => (st.banner?.id === id ? { banner: null } : {})), 1800);
    }
    if (lunge !== null) setTimeout(() => set({ lunge: null }), 350);
  }

  /** Apply an action to the current battle; returns the error, if any. */
  function apply(action: Action): string | undefined {
    const b = get().battle;
    if (!b) return 'No battle';
    const r = applyAction(db, b.game, action);
    if (r.error) return r.error;
    set({ battle: { ...b, game: r.state } });
    present(r.events);
    if (r.state.phase === 'over') finish(r.state);
    return undefined;
  }

  function finish(game: GameState) {
    const b = get().battle;
    if (!b || b.result) return;
    const result = game.winner === HUMAN ? 'win' : game.winner === 'draw' ? 'draw' : 'loss';
    set({ battle: { ...b, result }, draft: null, selected: null });
    if (b.config.mode === 'arena') {
      const run = get().arena;
      if (run) {
        const updated = recordResult(run, b.config.opponent.heroId, b.config.opponent.name, result === 'win');
        save('spellfuse.arena.v1', updated);
        const best = Math.max(get().arenaBest, updated.wins);
        save('spellfuse.arenaBest.v1', { best });
        set({ arena: updated, arenaBest: best });
      }
    }
  }

  async function runAI() {
    const start = get().battle;
    if (!start || start.aiThinking) return;
    const myId = start.id;
    set({ battle: { ...start, aiThinking: true } });
    try {
      for (let guard = 0; guard < 80; guard++) {
        const b = get().battle;
        if (!b || b.id !== myId || b.game.phase !== 'main' || b.game.active !== AI) break;
        await sleep(AI_DELAY[get().settings.aiSpeed]);
        const cur = get().battle;
        if (!cur || cur.id !== myId) return;
        const cfg: AIConfig = { difficulty: cur.config.difficulty };
        let action = await requestAIAction(viewFor(cur.game, AI), cfg);
        if (get().battle?.id !== myId) return;
        if (guard >= 60) action = { type: 'endTurn' };
        if (apply(action)) apply({ type: 'endTurn' });
      }
    } finally {
      const b = get().battle;
      if (b && b.id === myId) set({ battle: { ...b, aiThinking: false } });
    }
  }

  function afterHumanAction() {
    const b = get().battle;
    if (b && b.game.phase === 'main' && b.game.active === AI) void runAI();
  }

  return {
    screen: 'menu',
    settings: load('spellfuse.settings.v1', DEFAULT_SETTINGS),
    battle: null,
    draft: null,
    selected: null,
    floaters: [],
    banner: null,
    lunge: null,
    toast: null,
    arena: loadRaw<ArenaRun>('spellfuse.arena.v1'),
    arenaBest: load('spellfuse.arenaBest.v1', { best: 0 }).best,

    go: (screen) => set({ screen, draft: null, selected: null }),

    setSettings: (p) => {
      const settings = { ...get().settings, ...p };
      save('spellfuse.settings.v1', settings);
      if (p.language) {
        applyCardLocale(db, p.language);
        void i18n.changeLanguage(p.language);
      }
      set({ settings });
    },

    startBattle: (config) => {
      const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
      let game = newGame(db, {
        seed,
        players: [
          { heroId: config.player.heroId, secondary: config.player.secondary, deck: config.player.cards },
          {
            heroId: config.opponent.heroId,
            secondary: config.opponent.secondary,
            deck: config.opponent.cards,
          },
        ],
      });
      game = applyAction(db, game, aiMulligan(db, viewFor(game, AI), AI)).state;
      set({
        screen: 'battle',
        battle: { id: ++battleSeq, config, game, log: [], aiThinking: false },
        draft: null,
        selected: null,
        floaters: [],
        banner: null,
      });
    },

    mulligan: (replace) => {
      const err = apply({ type: 'mulligan', player: HUMAN, replace });
      if (err) get().showToast(err);
      else afterHumanAction();
    },

    dispatch: (action) => {
      const b = get().battle;
      if (!b || b.game.active !== HUMAN || b.aiThinking) return false;
      const err = apply(action);
      if (err) {
        get().showToast(err);
        return false;
      }
      set({ draft: null, selected: null });
      afterHumanAction();
      return true;
    },

    selectCard: (uid) => set({ selected: uid, draft: null }),

    beginDraft: (d) => {
      set({ draft: d, selected: null });
      const b = get().battle;
      if (!b) return;
      const step = nextStep(db, b.game, HUMAN, d, tu);
      if (!step) get().dispatch(toAction(d));
      else if (step.t === 'secondSpell' && !step.candidates.length) {
        set({ draft: null });
        get().showToast(tu('step.noPartner'));
      } else if (step.t === 'unit' && !step.candidates.length) {
        set({ draft: null });
        get().showToast(tu('step.noUnit'));
      }
    },

    fillDraft: (field, value) => {
      const d = get().draft;
      if (!d) return;
      get().beginDraft(assign(d, field, value));
    },

    updateDraft: (d) => set({ draft: d }),

    cancelDraft: () => set({ draft: null, selected: null }),

    concede: () => {
      apply({ type: 'concede', player: HUMAN });
    },

    leaveBattle: () => {
      const b = get().battle;
      set({
        battle: null,
        draft: null,
        selected: null,
        screen: b?.config.mode === 'arena' ? 'arena' : 'menu',
      });
    },

    showToast: (text) => {
      set({ toast: text });
      setTimeout(() => set((st) => (st.toast === text ? { toast: null } : {})), 2600);
    },

    arenaStart: (difficulty) => {
      const run = newRun(db, difficulty, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
      save('spellfuse.arena.v1', run);
      set({ arena: run });
    },
    arenaChooseHero: (i) => {
      const run = get().arena;
      if (!run) return;
      const next = chooseHero(db, run, i);
      save('spellfuse.arena.v1', next);
      set({ arena: next });
    },
    arenaPick: (cardId) => {
      const run = get().arena;
      if (!run) return;
      const next = pickCard(db, run, cardId);
      save('spellfuse.arena.v1', next);
      set({ arena: next });
    },
    arenaPlay: () => {
      const run = get().arena;
      if (!run?.hero || run.status !== 'ready') return;
      const opp: Opponent = nextOpponent(db, run);
      const heroName = (id: string) => db.heroes.get(id)?.name ?? id;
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
    arenaAbandon: () => {
      save('spellfuse.arena.v1', null);
      set({ arena: null });
    },
  };
});
