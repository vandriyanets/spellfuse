/** The balance targets the report checks (docs/BALANCE.md). Percentages are 0–100. */
export const REPORT_TARGETS = {
  firstPlayerWinPct: { min: 47, max: 53 },
  turnsPerPlayer: { min: 8, max: 12 },
  fusionGamesPct: { min: 60 },
  infusionsPerGame: { min: 0.5 },
  /** Draws should almost never happen. */
  maxDrawShare: 0.01,
  /** A starter deck's overall win rate. */
  deckWinPct: { min: 45, max: 55 },
  /** Matchups outside this range are printed in bold. */
  matchupWinPct: { min: 35, max: 65 },
  /** A card is flagged when its deck-adjusted impact is beyond ± this many points… */
  flaggedImpact: 8,
  /** …over at least this many games (or a fifth of all games, if fewer). */
  flaggedMinGames: 150,
  flaggedGamesDivisor: 5,
} as const;

/** Win % that a card's results are compared with when its deck's own rate isn't meaningful. */
export const EVEN_WIN_SHARE = 0.5;

/** Report numbers are shown with one decimal. */
/** Shares are reported as percentages. */
export const PERCENT = 100;

export const fixed = (value: number): string => value.toFixed(1);
