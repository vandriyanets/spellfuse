import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadParsed, save } from './storage';
import { ArenaBestSchema, SavedSettingsSchema } from './store/savedSchemas';

function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => items.delete(key),
    setItem: (key, value) => items.set(key, value),
  };
}

describe('saved data', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads a save that matches its schema', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    save('best', { best: 4 });
    expect(loadParsed('best', ArenaBestSchema)).toEqual({ best: 4 });
  });

  it('keeps the fields an older settings save has, and only those', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    save('settings', { language: 'pl', volume: 40 });
    expect(loadParsed('settings', SavedSettingsSchema)).toEqual({ language: 'pl', volume: 40 });
  });

  it('ignores a save that does not match, or is not JSON', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    save('settings', { theme: 'neon', volume: 400 });
    expect(loadParsed('settings', SavedSettingsSchema)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    localStorage.setItem('best', '{oops');
    expect(loadParsed('best', ArenaBestSchema)).toBeNull();
    expect(loadParsed('missing', ArenaBestSchema)).toBeNull();
  });
});
