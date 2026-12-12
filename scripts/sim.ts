/**
 * Balance simulator: AI-vs-AI games with a markdown report.
 *
 *   pnpm sim                         # starter-deck round robin, 100 games per pairing
 *   pnpm sim --games 400             # more games
 *   pnpm sim --mode ladder           # Hard vs Normal, Normal vs Easy
 *   pnpm sim --mode arena            # random AI-drafted decks
 *   pnpm sim --set fusionDiscount=0  # override any content/rules.json value
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import type { AIConfig, Difficulty } from '../src/ai/ai';
import { draftDeck } from '../src/ai/draft';
import { buildDB, type ContentDB, rawContent } from '../src/content/db';
import type { CoreElement, Rules } from '../src/content/schema';
import { hashSeed } from '../src/engine/rng';
import type { GameConfig, PlayerId } from '../src/engine/types';
import { runGame } from '../src/sim/runGame';

const args = process.argv.slice(2);
const arg = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? def) : def;
};
const overrides: Partial<Rules> = {};
args.forEach((a, i) => {
  if (a === '--set') {
    const [k, v] = (args[i + 1] ?? '').split('=');
    if (k && v !== undefined) {
      const parsed = v === 'true' ? true : v === 'false' ? false : Number.isNaN(Number(v)) ? v : Number(v);
      (overrides as Record<string, unknown>)[k] = parsed;
    }
  }
});
const GAMES = Number(arg('games', '100'));
const MODE = arg('mode', 'decks');
const DIFF = arg('difficulty', 'normal') as Difficulty;
const SEED = Number(arg('seed', '1'));
const db: ContentDB = buildDB(rawContent, overrides);

interface Entry {
  label: string;
  hero: string;
  secondary: CoreElement;
  cards: string[];
}

interface Tally {
  games: number;
  wins: number;
}
const tally = () => ({ games: 0, wins: 0 });
const pct = (t: Tally) => (t.games ? (100 * t.wins) / t.games : 0);
const fmt = (n: number) => n.toFixed(1);

const deckStats = new Map<string, Tally>();
const matchups = new Map<string, Tally>();
const cardPlayed = new Map<string, Tally>();
/** card -> deck label -> tally, to compute win rate relative to the deck's baseline. */
const cardByDeck = new Map<string, Map<string, Tally>>();
const reactions = new Map<string, number>();
const firstPlayer = tally();
let games = 0;
let draws = 0;
let turnsTotal = 0;
let fusionGames = 0;
let fusions = 0;
let infusions = 0;
let ascensions = 0;
let glyphs = 0;
let illegal = 0;
let capped = 0;
const ladder = new Map<string, Tally>();

function record(a: Entry, b: Entry, cfg: GameConfig, ais: [AIConfig, AIConfig]) {
  const r = runGame(db, cfg, ais);
  const s = r.state;
  games++;
  illegal += r.illegal;
  turnsTotal += s.turn / 2;
  if (s.winner === 'draw' || s.winner === null) {
    draws++;
    if (s.turn >= db.rules.turnCap * 2) capped++;
  }
  const entries = [a, b];
  for (const pid of [0, 1] as PlayerId[]) {
    const e = entries[pid]!;
    const won = s.winner === pid ? 1 : 0;
    const d = deckStats.get(e.label) ?? tally();
    d.games++;
    d.wins += won;
    deckStats.set(e.label, d);
    const key = `${e.label} vs ${entries[1 - pid]!.label}`;
    const m = matchups.get(key) ?? tally();
    m.games++;
    m.wins += won;
    matchups.set(key, m);
    const p = s.players[pid];
    for (const id of new Set(p.stats.played)) {
      const c = cardPlayed.get(id) ?? tally();
      c.games++;
      c.wins += won;
      cardPlayed.set(id, c);
      const byDeck = cardByDeck.get(id) ?? new Map<string, Tally>();
      const cd = byDeck.get(e.label) ?? tally();
      cd.games++;
      cd.wins += won;
      byDeck.set(e.label, cd);
      cardByDeck.set(id, byDeck);
    }
    fusions += p.stats.fusions;
    infusions += p.stats.infusions;
    ascensions += p.stats.ascensions;
    glyphs += p.stats.glyphsFired;
    for (const rx of p.stats.reactions) reactions.set(rx, (reactions.get(rx) ?? 0) + 1);
    const lk = `${ais[pid].difficulty} vs ${ais[1 - pid]!.difficulty}`;
    if (ais[0].difficulty !== ais[1].difficulty) {
      const l = ladder.get(lk) ?? tally();
      l.games++;
      l.wins += won;
      ladder.set(lk, l);
    }
  }
  if (s.players[0].stats.fusions + s.players[1].stats.fusions > 0) fusionGames++;
  if (s.winner === 0 || s.winner === 1) {
    firstPlayer.games++;
    if (s.winner === s.firstPlayer) firstPlayer.wins++;
  }
}

const starter: Entry[] = db.decks.map((d) => ({
  label: d.name,
  hero: d.hero,
  secondary: d.secondary,
  cards: d.cards,
}));
const t0 = Date.now();

if (MODE === 'decks') {
  for (let i = 0; i < starter.length; i++) {
    for (let j = i + 1; j < starter.length; j++) {
      for (let g = 0; g < GAMES; g++) {
        const a = starter[i]!;
        const b = starter[j]!;
        const cfg: GameConfig = {
          seed: hashSeed(SEED, i, j, g),
          firstPlayer: (g % 2) as PlayerId,
          players: [
            { heroId: a.hero, secondary: a.secondary, deck: a.cards },
            { heroId: b.hero, secondary: b.secondary, deck: b.cards },
          ],
        };
        record(a, b, cfg, [{ difficulty: DIFF }, { difficulty: DIFF }]);
      }
      process.stdout.write('.');
    }
  }
} else if (MODE === 'ladder') {
  const pairs: [Difficulty, Difficulty][] = [
    ['hard', 'normal'],
    ['normal', 'easy'],
  ];
  for (const [x, y] of pairs) {
    for (let g = 0; g < GAMES; g++) {
      const a = starter[g % starter.length]!;
      const b = starter[(g * 7 + 3) % starter.length]!;
      const cfg: GameConfig = {
        seed: hashSeed(SEED, x, y, g),
        firstPlayer: (g % 2) as PlayerId,
        players: [
          { heroId: a.hero, secondary: a.secondary, deck: a.cards },
          { heroId: b.hero, secondary: b.secondary, deck: b.cards },
        ],
      };
      const ais: [AIConfig, AIConfig] =
        g % 4 < 2
          ? [{ difficulty: x, budgetMs: 150 }, { difficulty: y }]
          : [{ difficulty: y }, { difficulty: x, budgetMs: 150 }];
      record(a, b, cfg, ais);
      if (g % 10 === 0) process.stdout.write('.');
    }
  }
} else if (MODE === 'arena') {
  const elements: CoreElement[] = ['fire', 'water', 'earth', 'air'];
  for (let g = 0; g < GAMES; g++) {
    const make = (k: number): Entry => {
      const holder = { rng: hashSeed(SEED, 'arena', g, k) };
      const main = elements[(g + k * 3) % 4]!;
      const secondary = elements[(g + k * 3 + 1 + (g % 3)) % 4]!;
      const sec = secondary === main ? elements[(elements.indexOf(main) + 1) % 4]! : secondary;
      const cards = draftDeck(db, main, sec, holder);
      return { label: `${main}/${sec}`, hero: `hero-${main}`, secondary: sec, cards };
    };
    const a = make(0);
    const b = make(1);
    const cfg: GameConfig = {
      seed: hashSeed(SEED, 'arena-game', g),
      firstPlayer: (g % 2) as PlayerId,
      players: [
        { heroId: a.hero, secondary: a.secondary, deck: a.cards },
        { heroId: b.hero, secondary: b.secondary, deck: b.cards },
      ],
    };
    record(a, b, cfg, [{ difficulty: DIFF }, { difficulty: DIFF }]);
    if (g % 20 === 0) process.stdout.write('.');
  }
}

// ───────────────────────── report ─────────────────────────
const secs = (Date.now() - t0) / 1000;
const lines: string[] = [];
const check = (ok: boolean) => (ok ? '✅' : '⚠️');
lines.push(`# Spellfuse balance report`, '');
lines.push(`Mode **${MODE}**, ${games} games, AI ${DIFF}, seed ${SEED}, ${secs.toFixed(0)}s.`);
if (Object.keys(overrides).length) lines.push(`Rule overrides: \`${JSON.stringify(overrides)}\``);
lines.push('', '## Targets', '');
const avgTurns = turnsTotal / Math.max(1, games);
const fp = pct(firstPlayer);
const fusionRate = (100 * fusionGames) / Math.max(1, games);
lines.push('| Metric | Value | Target | |', '|---|---|---|---|');
lines.push(`| First player win rate | ${fmt(fp)}% | 47–53% | ${check(fp >= 47 && fp <= 53)} |`);
lines.push(`| Turns per player | ${fmt(avgTurns)} | 8–12 | ${check(avgTurns >= 8 && avgTurns <= 12)} |`);
lines.push(`| Games with a fusion | ${fmt(fusionRate)}% | ≥ 60% | ${check(fusionRate >= 60)} |`);
lines.push(
  `| Infusions per game | ${fmt(infusions / Math.max(1, games))} | ≥ 0.5 | ${check(infusions / games >= 0.5)} |`,
);
lines.push(`| Fusions per game | ${fmt(fusions / Math.max(1, games))} | | |`);
lines.push(`| Ascensions per game | ${fmt(ascensions / Math.max(1, games))} | | |`);
lines.push(`| Glyphs fired per game | ${fmt(glyphs / Math.max(1, games))} | | |`);
lines.push(`| Draws (turn cap) | ${draws} (${capped}) | ~0 | ${check(draws <= games * 0.01)} |`);
lines.push(`| Illegal AI actions | ${illegal} | 0 | ${check(illegal === 0)} |`);

if (MODE !== 'ladder') {
  lines.push('', '## Decks', '', '| Deck | Games | Win % | |', '|---|---|---|---|');
  for (const [k, t] of [...deckStats].sort((x, y) => pct(y[1]) - pct(x[1]))) {
    lines.push(
      `| ${k} | ${t.games} | ${fmt(pct(t))} | ${check(MODE === 'arena' || (pct(t) >= 45 && pct(t) <= 55))} |`,
    );
  }
}
if (MODE === 'decks') {
  lines.push('', '## Matchups (row deck win %)', '');
  const names = starter.map((d) => d.label);
  lines.push(`| | ${names.join(' | ')} |`, `|---|${names.map(() => '---').join('|')}|`);
  for (const a of names) {
    const row = names.map((b) => {
      if (a === b) return '—';
      const m = matchups.get(`${a} vs ${b}`);
      const v = m ? pct(m) : 0;
      return `${v < 35 || v > 65 ? '**' : ''}${fmt(v)}${v < 35 || v > 65 ? '**' : ''}`;
    });
    lines.push(`| ${a} | ${row.join(' | ')} |`);
  }
}
if (ladder.size) {
  lines.push('', '## AI ladder', '', '| Pairing | Games | Win % |', '|---|---|---|');
  for (const [k, t] of ladder) lines.push(`| ${k} | ${t.games} | ${fmt(pct(t))} |`);
}
lines.push('', '## Reactions', '', '| Reaction | Count |', '|---|---|');
for (const [k, v] of [...reactions].sort((x, y) => y[1] - x[1])) lines.push(`| ${k} | ${v} |`);

/** Win % when played minus the win % of the decks it was played from (removes deck-strength bias). */
const impact = (id: string) => {
  let n = 0;
  let diff = 0;
  for (const [label, t] of cardByDeck.get(id) ?? []) {
    const base = deckStats.get(label);
    if (!base || MODE === 'arena') {
      n += t.games;
      diff += t.wins - t.games * 0.5;
      continue;
    }
    n += t.games;
    diff += t.wins - (t.games * base.wins) / base.games;
  }
  return n ? (100 * diff) / n : 0;
};
const minGames = Math.min(150, games / 5);
const flagged = [...cardPlayed]
  .filter(([id, t]) => !db.cards.get(id)?.token && t.games >= minGames && Math.abs(impact(id)) > 8)
  .sort((x, y) => impact(y[0]) - impact(x[0]));
lines.push('', '## Flagged cards (deck-adjusted impact beyond ±8 points)', '');
if (!flagged.length) lines.push('None.');
else {
  lines.push('| Card | Games played in | Win % | Impact |', '|---|---|---|---|');
  for (const [id, t] of flagged)
    lines.push(`| ${id} | ${t.games} | ${fmt(pct(t))} | ${impact(id) > 0 ? '+' : ''}${fmt(impact(id))} |`);
}
lines.push(
  '',
  '<details><summary>All cards</summary>',
  '',
  '| Card | Games | Win % | Impact |',
  '|---|---|---|---|',
);
for (const [id, t] of [...cardPlayed].sort((x, y) => impact(y[0]) - impact(x[0]))) {
  lines.push(`| ${id} | ${t.games} | ${fmt(pct(t))} | ${fmt(impact(id))} |`);
}
lines.push('', '</details>', '');

mkdirSync('reports', { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const file = `reports/balance-${MODE}-${stamp}.md`;
writeFileSync(file, lines.join('\n'));
writeFileSync(
  file.replace(/\.md$/, '.json'),
  JSON.stringify(
    {
      mode: MODE,
      games,
      overrides,
      decks: Object.fromEntries(deckStats),
      cards: Object.fromEntries(cardPlayed),
    },
    null,
    2,
  ),
);
console.log(`\n${lines.slice(0, 18).join('\n')}\n\nFull report: ${file}`);
