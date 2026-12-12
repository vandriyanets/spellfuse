import { tr } from '../../../i18n/core';

/** Words rendered in bold inside rules text. */
function keywordPattern() {
  const words = [
    ...['guardian', 'swift', 'ranged', 'barrier', 'lifebond', 'elusive', 'echo'].map((k) => tr(`kw.${k}`)),
    ...['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'].map((k) => tr(`trigger.${k}`)),
    'Attunement',
    'Overcharge',
    'Freeze',
    'Hush',
  ];
  return new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
}
let cached: { split: RegExp; test: RegExp } | null = null;

export function RulesText({ lines }: { lines: string[] }) {
  if (!cached) {
    const split = keywordPattern();
    cached = { split, test: new RegExp(`^${split.source}$`) };
  }
  const { split: re, test } = cached;
  return (
    <>
      {lines.map((line, i) => (
        <div key={i}>
          {line
            .split(re)
            .map((part, j) =>
              test.test(part) ? <strong key={j}>{part}</strong> : <span key={j}>{part}</span>,
            )}
        </div>
      ))}
    </>
  );
}
