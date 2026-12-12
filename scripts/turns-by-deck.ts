import { getDB } from '../src/content/db';
import { hashSeed } from '../src/engine/rng';
import type { PlayerId } from '../src/engine/types';
import { runGame } from '../src/sim/runGame';

const db = getDB();
const n = Number(process.argv[2] ?? 40);
const per = new Map<string, number[]>();
for (let i = 0; i < db.decks.length; i++)
  for (let j = i; j < db.decks.length; j++) {
    let t = 0;
    for (let g = 0; g < n; g++) {
      const a = db.decks[i]!,
        b = db.decks[j]!;
      const r = runGame(
        db,
        {
          seed: hashSeed(i, j, g),
          firstPlayer: (g % 2) as PlayerId,
          players: [
            { heroId: a.hero, secondary: a.secondary, deck: a.cards },
            { heroId: b.hero, secondary: b.secondary, deck: b.cards },
          ],
        },
        [{ difficulty: 'normal' }, { difficulty: 'normal' }],
      );
      t += r.state.turn / 2;
    }
    for (const k of new Set([i, j])) {
      const l = per.get(db.decks[k]!.name) ?? [];
      l.push(t / n);
      per.set(db.decks[k]!.name, l);
    }
    if (i === j) console.log(`mirror ${db.decks[i]!.name}: ${(t / n).toFixed(1)}`);
  }
for (const [k, v] of per) console.log(k.padEnd(16), (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1));
