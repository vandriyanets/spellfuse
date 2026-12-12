import type { Difficulty } from '../ai';
import type { Rules } from '../content/schema';

export type SimMode = 'decks' | 'ladder' | 'arena';

export interface SimOptions {
  mode: SimMode;
  games: number;
  difficulty: Difficulty;
  seed: number;
  overrides: Partial<Rules>;
}

/** `--set key=value` values: booleans and numbers are parsed, anything else stays a string. */
function parseValue(v: string): unknown {
  if (v === 'true') return true;
  if (v === 'false') return false;
  return Number.isNaN(Number(v)) ? v : Number(v);
}

export function parseSimArgs(args: string[]): SimOptions {
  const arg = (name: string, def: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? (args[i + 1] ?? def) : def;
  };
  const overrides: Record<string, unknown> = {};
  args.forEach((a, i) => {
    if (a !== '--set') return;
    const [k, v] = (args[i + 1] ?? '').split('=');
    if (k && v !== undefined) overrides[k] = parseValue(v);
  });
  return {
    mode: arg('mode', 'decks') as SimMode,
    games: Number(arg('games', '100')),
    difficulty: arg('difficulty', 'normal') as Difficulty,
    seed: Number(arg('seed', '1')),
    overrides: overrides as Partial<Rules>,
  };
}
