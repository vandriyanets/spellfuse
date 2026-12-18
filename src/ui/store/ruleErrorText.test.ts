import { afterAll, describe, expect, it } from 'vitest';
import { RULE_ERROR_CODES } from '../../engine/errors';
import { i18n } from '../../i18n/core';
import { ruleErrorText } from './ruleErrorText';

describe('rule errors', () => {
  afterAll(() => i18n.changeLanguage('en'));

  it.each(['en', 'ru', 'pl'])('has a real message for every engine error code in %s', async (language) => {
    await i18n.changeLanguage(language);
    for (const code of RULE_ERROR_CODES) {
      const text = ruleErrorText({ code });
      expect(text, code).not.toContain('ruleError.');
      expect(text, code).not.toContain('{{');
    }
  });

  it("is in the player's language", async () => {
    await i18n.changeLanguage('en');
    const english = ruleErrorText({ code: 'notEnoughMana' });
    await i18n.changeLanguage('ru');
    const russian = ruleErrorText({ code: 'notEnoughMana' });
    await i18n.changeLanguage('pl');
    const polish = ruleErrorText({ code: 'notEnoughMana' });
    expect(new Set([english, russian, polish]).size).toBe(3);
  });
});
