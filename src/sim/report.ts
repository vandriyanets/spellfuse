import type { ContentDB } from '../content/db';
import type { SimOptions } from './args';
import { fixed, PERCENT, REPORT_TARGETS } from './reportTargets';
import { pct, type SimStats, type Tally } from './stats';

const check = (ok: boolean): string => (ok ? '✅' : '⚠️');
const within = (value: number, range: { min: number; max: number }): boolean =>
  value >= range.min && value <= range.max;
const rangeText = (range: { min: number; max: number }): string => `${range.min}–${range.max}`;

function targets(stats: SimStats): string[] {
  const games = Math.max(1, stats.games);
  const avgTurns = stats.turns / games;
  const firstPlayerPct = pct(stats.firstPlayer);
  const fusionRate = (PERCENT * stats.fusionGames) / games;
  const infusionRate = stats.infusions / games;
  const { firstPlayerWinPct, turnsPerPlayer, fusionGamesPct, infusionsPerGame, maxDrawShare } =
    REPORT_TARGETS;
  return [
    '## Targets',
    '',
    '| Metric | Value | Target | |',
    '|---|---|---|---|',
    `| First player win rate | ${fixed(firstPlayerPct)}% | ${rangeText(firstPlayerWinPct)}% | ${check(within(firstPlayerPct, firstPlayerWinPct))} |`,
    `| Turns per player | ${fixed(avgTurns)} | ${rangeText(turnsPerPlayer)} | ${check(within(avgTurns, turnsPerPlayer))} |`,
    `| Games with a fusion | ${fixed(fusionRate)}% | ≥ ${fusionGamesPct.min}% | ${check(fusionRate >= fusionGamesPct.min)} |`,
    `| Infusions per game | ${fixed(infusionRate)} | ≥ ${infusionsPerGame.min} | ${check(stats.infusions / stats.games >= infusionsPerGame.min)} |`,
    `| Fusions per game | ${fixed(stats.fusions / games)} | | |`,
    `| Ascensions per game | ${fixed(stats.ascensions / games)} | | |`,
    `| Glyphs fired per game | ${fixed(stats.glyphs / games)} | | |`,
    `| Draws (turn cap) | ${stats.draws} (${stats.capped}) | ~0 | ${check(stats.draws <= stats.games * maxDrawShare)} |`,
    `| Illegal AI actions | ${stats.illegal} | 0 | ${check(stats.illegal === 0)} |`,
  ];
}

const byWinRate = (left: [string, Tally], right: [string, Tally]): number => pct(right[1]) - pct(left[1]);

function deckRows(stats: SimStats, options: SimOptions): string[] {
  const rows = ['', '## Decks', '', '| Deck | Games | Win % | |', '|---|---|---|---|'];
  for (const [label, tally] of [...stats.decks].sort(byWinRate)) {
    const ok = options.mode === 'arena' || within(pct(tally), REPORT_TARGETS.deckWinPct);
    rows.push(`| ${label} | ${tally.games} | ${fixed(pct(tally))} | ${check(ok)} |`);
  }
  return rows;
}

function matchupRows(stats: SimStats, names: string[]): string[] {
  const rows = ['', '## Matchups (row deck win %)', ''];
  rows.push(`| | ${names.join(' | ')} |`, `|---|${names.map(() => '---').join('|')}|`);
  for (const rowDeck of names) {
    const cells = names.map((columnDeck) => {
      if (rowDeck === columnDeck) {
        return '—';
      }
      const matchup = stats.matchups.get(`${rowDeck} vs ${columnDeck}`);
      const winPct = matchup ? pct(matchup) : 0;
      const bold = within(winPct, REPORT_TARGETS.matchupWinPct) ? '' : '**';
      return `${bold}${fixed(winPct)}${bold}`;
    });
    rows.push(`| ${rowDeck} | ${cells.join(' | ')} |`);
  }
  return rows;
}

function decks(stats: SimStats, options: SimOptions, starterNames: string[]): string[] {
  const rows: string[] = [];
  if (options.mode !== 'ladder') {
    rows.push(...deckRows(stats, options));
  }
  if (options.mode === 'decks') {
    rows.push(...matchupRows(stats, starterNames));
  }
  if (stats.ladder.size) {
    rows.push('', '## AI ladder', '', '| Pairing | Games | Win % |', '|---|---|---|');
    for (const [pairing, tally] of stats.ladder) {
      rows.push(`| ${pairing} | ${tally.games} | ${fixed(pct(tally))} |`);
    }
  }
  return rows;
}

function cards(db: ContentDB, stats: SimStats, options: SimOptions): string[] {
  const impact = (id: string) => stats.impact(id, { vsHalf: options.mode === 'arena' });
  const byImpact = (left: [string, Tally], right: [string, Tally]) => impact(right[0]) - impact(left[0]);
  const rows = ['', '## Reactions', '', '| Reaction | Count |', '|---|---|'];
  for (const [reaction, count] of [...stats.reactions].sort((left, right) => right[1] - left[1])) {
    rows.push(`| ${reaction} | ${count} |`);
  }
  const { flaggedImpact, flaggedMinGames, flaggedGamesDivisor } = REPORT_TARGETS;
  const minGames = Math.min(flaggedMinGames, stats.games / flaggedGamesDivisor);
  const flagged = [...stats.cardPlayed]
    .filter(([id, tally]) => !db.cards.get(id)?.token && tally.games >= minGames)
    .filter(([id]) => Math.abs(impact(id)) > flaggedImpact)
    .sort(byImpact);
  rows.push('', `## Flagged cards (deck-adjusted impact beyond ±${flaggedImpact} points)`, '');
  if (flagged.length) {
    rows.push('| Card | Games played in | Win % | Impact |', '|---|---|---|---|');
    for (const [id, tally] of flagged) {
      const sign = impact(id) > 0 ? '+' : '';
      rows.push(`| ${id} | ${tally.games} | ${fixed(pct(tally))} | ${sign}${fixed(impact(id))} |`);
    }
  } else {
    rows.push('None.');
  }
  rows.push(
    '',
    '<details><summary>All cards</summary>',
    '',
    '| Card | Games | Win % | Impact |',
    '|---|---|---|---|',
  );
  for (const [id, tally] of [...stats.cardPlayed].sort(byImpact)) {
    rows.push(`| ${id} | ${tally.games} | ${fixed(pct(tally))} | ${fixed(impact(id))} |`);
  }
  rows.push('', '</details>', '');
  return rows;
}

/** The markdown balance report, as lines. */
export function renderReport(db: ContentDB, stats: SimStats, options: SimOptions, seconds: number): string[] {
  const head = [
    '# Spellfuse balance report',
    '',
    `Mode **${options.mode}**, ${stats.games} games, AI ${options.difficulty}, seed ${options.seed}, ${seconds.toFixed(0)}s.`,
  ];
  if (Object.keys(options.overrides).length) {
    head.push(`Rule overrides: \`${JSON.stringify(options.overrides)}\``);
  }
  const starterNames = db.decks.map((deck) => deck.name);
  return [
    ...head,
    '',
    ...targets(stats),
    ...decks(stats, options, starterNames),
    ...cards(db, stats, options),
  ];
}

export interface ReportJson {
  mode: SimOptions['mode'];
  games: number;
  overrides: SimOptions['overrides'];
  decks: Record<string, Tally>;
  cards: Record<string, Tally>;
}

/** Compact machine-readable summary written next to the markdown report. */
export function reportJson(stats: SimStats, options: SimOptions): ReportJson {
  return {
    mode: options.mode,
    games: stats.games,
    overrides: options.overrides,
    decks: Object.fromEntries(stats.decks),
    cards: Object.fromEntries(stats.cardPlayed),
  };
}
