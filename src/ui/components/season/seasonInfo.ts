import { Flower2, Leaf, type LucideIcon, Snowflake, Sun } from 'lucide-react';
import type { ContentDB } from '../../../content/db';
import { type CardDef, SEASONS, type Season } from '../../../content/schema';
import { effectsText } from '../../../content/text';
import { tr } from '../../../i18n/core';

/** The Wheel of the Year as the UI shows it: icons, colors and the season texts. */

export const SEASON_ICON: Record<Season, LucideIcon> = {
  spring: Flower2,
  summer: Sun,
  autumn: Leaf,
  winter: Snowflake,
};

export const nextSeason = (s: Season): Season => SEASONS[(SEASONS.indexOf(s) + 1) % SEASONS.length]!;

export const seasonName = (s: Season) => tr(`season.${s}`);

/** The season's painted emblem and the texture of its quarter of the wheel (paths under public/). */
export const seasonArt = (db: ContentDB, s: Season) => db.seasons.seasons[s].art.image;
export const seasonField = (db: ContentDB, s: Season) => db.seasons.seasons[s].field.image;

/** What the season does for its keeper, one sentence per blessing in seasons.json. */
export function blessingText(db: ContentDB, s: Season): string {
  const b = db.seasons.seasons[s];
  const parts: string[] = [];
  if (b.unitHealth) parts.push(tr('seasonBlessing.unitHealth', { n: b.unitHealth }));
  if (b.spellDamage) parts.push(tr('seasonBlessing.spellDamage', { n: b.spellDamage }));
  if (b.farewellRepeats)
    parts.push(
      tr('seasonBlessing.farewellRepeats', { count: b.farewellRepeats, times: b.farewellRepeats + 1 }),
    );
  if (b.duskArmor) parts.push(tr('seasonBlessing.duskArmor', { n: b.duskArmor }));
  return parts.join(' ');
}

/** The Gift Turn the Page grants on entering this season: "Sunbeam: deal 2 damage…". */
export function giftText(db: ContentDB, s: Season): { name: string; text: string } {
  const g = db.seasons.seasons[s].gift;
  return { name: tr(`seasonGift.${s}`, { defaultValue: g.name }), text: effectsText(db, g.effects) };
}

/** The card has an "In <season>" bonus that applies right now (not a "when it begins" trigger). */
export const seasonLive = (def: CardDef, season: Season | undefined) =>
  !!season && def.effects.some((e) => e.on !== 'season' && e.if?.season === season);
