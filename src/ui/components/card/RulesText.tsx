import { tRules } from '../../../i18n/core';

/** Words rendered in bold inside rules text. */
function keywordPattern() {
  const words = [
    ...['guardian', 'swift', 'ranged', 'barrier', 'lifebond', 'elusive', 'echo'].map((key) =>
      tRules(`kw.${key}`),
    ),
    ...['arrive', 'farewell', 'dawn', 'dusk', 'spellsong'].map((key) => tRules(`trigger.${key}`)),
    'Attunement',
    'Overcharge',
    'Freeze',
    'Hush',
  ];
  return new RegExp(`(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
}
let cached: { split: RegExp; test: RegExp } | null = null;

export function RulesText({ lines }: { lines: string[] }) {
  if (!cached) {
    const split = keywordPattern();
    cached = { split, test: new RegExp(`^${split.source}$`) };
  }
  const { split: splitter, test } = cached;
  return (
    <>
      {lines.map((line, lineIndex) => (
        <div key={lineIndex}>
          {line
            .split(splitter)
            .map((part, partIndex) =>
              test.test(part) ? <strong key={partIndex}>{part}</strong> : <span key={partIndex}>{part}</span>,
            )}
        </div>
      ))}
    </>
  );
}
