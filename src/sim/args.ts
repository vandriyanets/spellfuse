import { DIFFICULTIES, type Difficulty } from '../ai';
import type { Rules } from '../content/schema';

export const SIM_MODES = ['decks', 'ladder', 'arena'] as const;
export type SimMode = (typeof SIM_MODES)[number];

export interface SimOptions {
  mode: SimMode;
  games: number;
  difficulty: Difficulty;
  seed: number;
  overrides: Partial<Rules>;
}

const DEFAULT_GAMES = 100;

/** `--set key=value` values: booleans and numbers are parsed, anything else stays a string. */
function parseValue(text: string): unknown {
  if (text === 'true') {
    return true;
  }
  if (text === 'false') {
    return false;
  }
  return Number.isNaN(Number(text)) ? text : Number(text);
}

function oneOf<Choice extends string>(choices: readonly Choice[], value: string, flag: string): Choice {
  const choice = choices.find((each) => each === value);
  if (!choice) {
    throw new Error(`--${flag} must be one of ${choices.join(', ')} (got "${value}")`);
  }
  return choice;
}

function wholeNumber(value: string, flag: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new Error(`--${flag} must be a whole number (got "${value}")`);
  }
  return parsed;
}

function ruleOverrides(args: string[]): Partial<Rules> {
  const overrides: Record<string, unknown> = {};
  args.forEach((arg, index) => {
    if (arg !== '--set') {
      return;
    }
    const [key, value] = (args[index + 1] ?? '').split('=');
    if (key && value !== undefined) {
      overrides[key] = parseValue(value);
    }
  });
  // Unknown keys and wrong types are caught when the overrides are merged into the parsed rules.
  return overrides as Partial<Rules>;
}

export function parseSimArgs(args: string[]): SimOptions {
  const flag = (name: string, fallback: string) => {
    const index = args.indexOf(`--${name}`);
    return index >= 0 ? (args[index + 1] ?? fallback) : fallback;
  };
  return {
    mode: oneOf(SIM_MODES, flag('mode', 'decks'), 'mode'),
    games: wholeNumber(flag('games', String(DEFAULT_GAMES)), 'games'),
    difficulty: oneOf(DIFFICULTIES, flag('difficulty', 'normal'), 'difficulty'),
    seed: wholeNumber(flag('seed', '1'), 'seed'),
    overrides: ruleOverrides(args),
  };
}
