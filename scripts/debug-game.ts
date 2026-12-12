import { aiMulligan, chooseAction, type Difficulty } from '../src/ai/ai';
import { getDB } from '../src/content/db';
import { applyAction, newGame, viewFor } from '../src/engine/engine';
import type { GameEvent, PlayerId } from '../src/engine/types';

const db = getDB();
const [ai, bi] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 4)];
const diff = (process.argv[4] ?? 'normal') as Difficulty;
const A = db.decks[ai]!;
const B = db.decks[bi]!;
let s = newGame(db, {
  seed: Number(process.argv[5] ?? 7),
  players: [
    { heroId: A.hero, secondary: A.secondary, deck: A.cards },
    { heroId: B.hero, secondary: B.secondary, deck: B.cards },
  ],
});
for (const pid of [0, 1] as PlayerId[]) s = applyAction(db, s, aiMulligan(db, viewFor(s, pid), pid)).state;
const name = (id: string) => db.cards.get(id)?.name ?? id;
const fmtEv = (e: GameEvent) => {
  switch (e.t) {
    case 'play':
      return `  P${e.player} plays ${name(e.cardId)}`;
    case 'cast':
      return `  P${e.player} casts ${name(e.cardId)}${e.overcharge ? ' (OVERCHARGED)' : ''}`;
    case 'fusion':
      return `  P${e.player} FUSES ${name(e.a)} + ${name(e.b)} -> ${e.reaction}`;
    case 'infuse':
      return `  P${e.player} infuses ${name(e.cardId)} (${e.element})`;
    case 'ascend':
      return `  ASCEND -> ${e.reaction}`;
    case 'glyphSet':
      return `  P${e.player} sets a glyph`;
    case 'glyph':
      return `  GLYPH ${name(e.cardId)} fires`;
    case 'attack':
      return `  P${e.player} attack ${e.attacker} -> ${e.target.kind === 'hero' ? `hero${e.target.player}` : e.target.uid}`;
    case 'power':
      return `  P${e.player} hero power`;
    case 'death':
      return `    dies: ${name(e.cardId)}`;
    case 'gameOver':
      return `GAME OVER winner ${e.winner}`;
    default:
      return null;
  }
};
let n = 0;
while (s.phase === 'main' && n++ < 2000) {
  const pid = s.active;
  const a = chooseAction(db, viewFor(s, pid), { difficulty: diff });
  const r = applyAction(db, s, a);
  if (r.error) {
    console.log('ILLEGAL', a, r.error);
    break;
  }
  s = r.state;
  for (const e of r.events) {
    if (e.t === 'turn') {
      const p = s.players[e.player];
      const o = s.players[1 - e.player]!;
      console.log(
        `T${e.turn} P${e.player} hp ${p.health}+${p.armor} mana ${p.maxMana} hand ${p.hand.length} board ${p.board.length} | opp hp ${o.health}+${o.armor} board ${o.board.length}`,
      );
    }
    const line = fmtEv(e);
    if (line) console.log(line);
  }
}
console.log(`${A.name} vs ${B.name}: winner`, s.winner, 'turns', s.turn);
