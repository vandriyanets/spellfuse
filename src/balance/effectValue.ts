import type { ContentDB } from '../content/db';
import type { Effect } from '../content/schema';
import { ENEMY_BOARD, FRIENDLY_BOARD, keywordValue, unitStatsValue, weaponStatsValue } from './budget';

/** Points for one effect (before trigger weights). */
export function effectValue(db: ContentDB, e: Effect): number {
  const n = e.amount ?? 0;
  const t = e.target ?? '';
  const count = e.count ?? 1;
  let v = 0;
  switch (e.do) {
    case 'damage': {
      const per: Record<string, number> = {
        'any-character': 1.5,
        'enemy-character': 1.5,
        'enemy-unit': 1.5,
        'any-unit': 1.5,
        'trigger-unit': 1.5,
        'enemy-hero': 0.8,
        'all-enemy-units': 1.5 * ENEMY_BOARD,
        'all-enemy-characters': 1.5 * ENEMY_BOARD + 0.8,
        'all-units': 1.5 * ENEMY_BOARD * 0.9,
        'random-enemy-unit': 1.2 * count,
        'random-enemy-character': 1.0 * count,
        'random-other-enemy-unit': 1.2,
        neighbours: 1.5 * 1.2,
      };
      v = (per[t] ?? 1) * n;
      break;
    }
    case 'heal':
      v = 0.5 * n * (t === 'all-friendly-characters' ? 2 : 1);
      break;
    case 'armor':
      v = 0.7 * n;
      break;
    case 'draw':
      v = 3 * (n || 1);
      break;
    case 'summon': {
      const tok = e.token ? db.cards.get(e.token) : undefined;
      v = (tok ? unitStatsValue(tok) : 2) * count;
      break;
    }
    case 'buff': {
      const a = e.attack ?? 0;
      const h = e.health ?? 0;
      const reach: Record<string, number> = {
        self: 1,
        'friendly-unit': 0.9,
        'all-friendly-units': 0.9 * FRIENDLY_BOARD,
        'all-other-friendly-units': 0.9 * (FRIENDLY_BOARD - 0.5),
        'all-enemy-units': ENEMY_BOARD,
      };
      const r = reach[t] ?? 0.9;
      if (a < 0) v = Math.abs(a) * 0.6 * r;
      else if (e.duration && e.duration !== 'permanent') v = a * 0.4 * r;
      else v = (a + h) * r;
      break;
    }
    case 'giveKeyword': {
      const reach: Record<string, number> = {
        'all-friendly-units': FRIENDLY_BOARD,
        'all-other-friendly-units': FRIENDLY_BOARD - 0.5,
      };
      v = keywordValue(e.keyword!, 3) * 0.9 * (reach[t] ?? 1);
      break;
    }
    case 'freeze':
      v =
        t === 'trigger-unit'
          ? 3.5
          : t === 'all-enemy-units'
            ? 1.5 * ENEMY_BOARD * 0.9
            : t.startsWith('random')
              ? 1.2 * count
              : 1.5;
      break;
    case 'hush':
      v = t === 'all-enemy-units' ? 2 * ENEMY_BOARD * 0.8 : 2;
      break;
    case 'bounce':
      v =
        t === 'all-enemy-units'
          ? 3 * ENEMY_BOARD
          : t === 'trigger-unit'
            ? 4.5
            : t === 'friendly-unit'
              ? 1
              : e.filter?.maxCost !== undefined
                ? 1.5
                : 2.5;
      break;
    case 'destroy':
      v = 8 * (e.filter ? 0.6 : 1);
      break;
    case 'transform':
      v = 7.5;
      break;
    case 'addToHand':
      v = (e.token === 'trigger-card' ? 5 : 2) * count;
      break;
    case 'costModify':
      v = 1.5 * n;
      break;
    case 'counter':
      v = 8;
      break;
    case 'gainMana':
      v = 2 * n;
      break;
    case 'equip': {
      const tok = e.token ? db.cards.get(e.token) : undefined;
      v = tok ? weaponStatsValue(tok) : 3;
      break;
    }
    case 'buffWeapon':
      v = 1.2 * ((e.attack ?? 0) + (e.durability ?? 0));
      break;
    // Season effects: first guesses, to be checked by simulation once Harvest cards exist.
    case 'advanceSeason':
      v = 1.5 * (n || 1);
      break;
    case 'setSeason':
      v = 1.5;
      break;
    case 'holdSeason':
      v = 1 * (n || 1);
      break;
    case 'seasonGift':
      v = 1.5;
      break;
  }
  return e.if ? v * 0.6 : v;
}
