import { Flower2, Leaf, type LucideIcon, Snowflake, Sun } from 'lucide-react';
import type { ContentDB } from '../../../content/db';
import type { CardDef, Season } from '../../../content/schema';
import { effectsText } from '../../../content/text';
import { tRules } from '../../../i18n/core';

/** The Wheel of the Year as the UI shows it: icons, colors and the season texts. */

export const SEASON_ICON: Record<Season, LucideIcon> = {
  spring: Flower2,
  summer: Sun,
  autumn: Leaf,
  winter: Snowflake,
};

export { nextSeason } from '../../../engine/seasons';

export const seasonName = (season: Season) => tRules(`season.${season}`);

/** The season's painted emblem and the texture of its quarter of the wheel (paths under public/). */
export const seasonArt = (db: ContentDB, season: Season): string => db.seasons.seasons[season].art.image;
export const seasonField = (db: ContentDB, season: Season): string => db.seasons.seasons[season].field.image;

/** What the season does for its keeper, one sentence per blessing in seasons.json. */
export function blessingText(db: ContentDB, season: Season): string {
  const blessing = db.seasons.seasons[season];
  const parts: string[] = [];
  if (blessing.unitHealth) {
    parts.push(tRules('seasonBlessing.unitHealth', { value: blessing.unitHealth }));
  }
  if (blessing.spellDamage) {
    parts.push(tRules('seasonBlessing.spellDamage', { value: blessing.spellDamage }));
  }
  if (blessing.farewellRepeats) {
    parts.push(
      tRules('seasonBlessing.farewellRepeats', {
        count: blessing.farewellRepeats,
        times: blessing.farewellRepeats + 1,
      }),
    );
  }
  if (blessing.duskArmor) {
    parts.push(tRules('seasonBlessing.duskArmor', { value: blessing.duskArmor }));
  }
  return parts.join(' ');
}

/** The Gift Turn the Page grants on entering this season: "Sunbeam: deal 2 damage…". */
export function giftText(db: ContentDB, season: Season): { name: string; text: string } {
  const gift = db.seasons.seasons[season].gift;
  return {
    name: tRules(`seasonGift.${season}`, { defaultValue: gift.name }),
    text: effectsText(db, gift.effects),
  };
}

/** The card has an "In <season>" bonus that applies right now (not a "when it begins" trigger). */
export const seasonLive = (def: CardDef, season: Season | undefined) =>
  !!season && def.effects.some((effect) => effect.on !== 'season' && effect.if?.season === season);
