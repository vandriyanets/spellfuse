import type { ContentDB } from '../content/db';
import type { SimOptions } from './args';
import { pct, type SimStats } from './stats';

const fmt = (n: number) => n.toFixed(1);
const check = (ok: boolean) => (ok ? '✅' : '⚠️');

function targets(s: SimStats): string[] {
  const g = Math.max(1, s.games);
  const avgTurns = s.turns / g;
  const fp = pct(s.firstPlayer);
  const fusionRate = (100 * s.fusionGames) / g;
  return [
    '## Targets',
    '',
    '| Metric | Value | Target | |',
    '|---|---|---|---|',
    `| First player win rate | ${fmt(fp)}% | 47–53% | ${check(fp >= 47 && fp <= 53)} |`,
    `| Turns per player | ${fmt(avgTurns)} | 8–12 | ${check(avgTurns >= 8 && avgTurns <= 12)} |`,
    `| Games with a fusion | ${fmt(fusionRate)}% | ≥ 60% | ${check(fusionRate >= 60)} |`,
    `| Infusions per game | ${fmt(s.infusions / g)} | ≥ 0.5 | ${check(s.infusions / s.games >= 0.5)} |`,
    `| Fusions per game | ${fmt(s.fusions / g)} | | |`,
    `| Ascensions per game | ${fmt(s.ascensions / g)} | | |`,
    `| Glyphs fired per game | ${fmt(s.glyphs / g)} | | |`,
    `| Draws (turn cap) | ${s.draws} (${s.capped}) | ~0 | ${check(s.draws <= s.games * 0.01)} |`,
    `| Illegal AI actions | ${s.illegal} | 0 | ${check(s.illegal === 0)} |`,
  ];
}

function decks(s: SimStats, o: SimOptions, starterNames: string[]): string[] {
  const out: string[] = [];
  if (o.mode !== 'ladder') {
    out.push('', '## Decks', '', '| Deck | Games | Win % | |', '|---|---|---|---|');
    for (const [k, t] of [...s.decks].sort((x, y) => pct(y[1]) - pct(x[1]))) {
      const ok = o.mode === 'arena' || (pct(t) >= 45 && pct(t) <= 55);
      out.push(`| ${k} | ${t.games} | ${fmt(pct(t))} | ${check(ok)} |`);
    }
  }
  if (o.mode === 'decks') {
    out.push('', '## Matchups (row deck win %)', '');
    out.push(`| | ${starterNames.join(' | ')} |`, `|---|${starterNames.map(() => '---').join('|')}|`);
    for (const a of starterNames) {
      const row = starterNames.map((b) => {
        if (a === b) return '—';
        const m = s.matchups.get(`${a} vs ${b}`);
        const v = m ? pct(m) : 0;
        const bold = v < 35 || v > 65 ? '**' : '';
        return `${bold}${fmt(v)}${bold}`;
      });
      out.push(`| ${a} | ${row.join(' | ')} |`);
    }
  }
  if (s.ladder.size) {
    out.push('', '## AI ladder', '', '| Pairing | Games | Win % |', '|---|---|---|');
    for (const [k, t] of s.ladder) out.push(`| ${k} | ${t.games} | ${fmt(pct(t))} |`);
  }
  return out;
}

function cards(db: ContentDB, s: SimStats, o: SimOptions): string[] {
  const vsHalf = o.mode === 'arena';
  const impact = (id: string) => s.impact(id, vsHalf);
  const out = ['', '## Reactions', '', '| Reaction | Count |', '|---|---|'];
  for (const [k, v] of [...s.reactions].sort((x, y) => y[1] - x[1])) out.push(`| ${k} | ${v} |`);
  const minGames = Math.min(150, s.games / 5);
  const flagged = [...s.cardPlayed]
    .filter(([id, t]) => !db.cards.get(id)?.token && t.games >= minGames && Math.abs(impact(id)) > 8)
    .sort((x, y) => impact(y[0]) - impact(x[0]));
  out.push('', '## Flagged cards (deck-adjusted impact beyond ±8 points)', '');
  if (!flagged.length) out.push('None.');
  else {
    out.push('| Card | Games played in | Win % | Impact |', '|---|---|---|---|');
    for (const [id, t] of flagged) {
      out.push(`| ${id} | ${t.games} | ${fmt(pct(t))} | ${impact(id) > 0 ? '+' : ''}${fmt(impact(id))} |`);
    }
  }
  out.push(
    '',
    '<details><summary>All cards</summary>',
    '',
    '| Card | Games | Win % | Impact |',
    '|---|---|---|---|',
  );
  for (const [id, t] of [...s.cardPlayed].sort((x, y) => impact(y[0]) - impact(x[0]))) {
    out.push(`| ${id} | ${t.games} | ${fmt(pct(t))} | ${fmt(impact(id))} |`);
  }
  out.push('', '</details>', '');
  return out;
}

/** The markdown balance report, as lines. */
export function renderReport(db: ContentDB, s: SimStats, o: SimOptions, seconds: number): string[] {
  const head = [
    '# Spellfuse balance report',
    '',
    `Mode **${o.mode}**, ${s.games} games, AI ${o.difficulty}, seed ${o.seed}, ${seconds.toFixed(0)}s.`,
  ];
  if (Object.keys(o.overrides).length) head.push(`Rule overrides: \`${JSON.stringify(o.overrides)}\``);
  return [
    ...head,
    '',
    ...targets(s),
    ...decks(
      s,
      o,
      db.decks.map((d) => d.name),
    ),
    ...cards(db, s, o),
  ];
}

/** Compact machine-readable summary written next to the markdown report. */
export function reportJson(s: SimStats, o: SimOptions) {
  return {
    mode: o.mode,
    games: s.games,
    overrides: o.overrides,
    decks: Object.fromEntries(s.decks),
    cards: Object.fromEntries(s.cardPlayed),
  };
}
