import { describe, expect, it } from 'vitest';
import { haloBeads, healthLevel } from './healthLevel';

describe('healthLevel', () => {
  it('is green from 20 Health up', () => {
    expect(healthLevel(30)).toBe('ok');
    expect(healthLevel(20)).toBe('ok');
  });

  it('is honey under 20', () => {
    expect(healthLevel(19)).toBe('low');
    expect(healthLevel(10)).toBe('low');
  });

  it('is red under 10', () => {
    expect(healthLevel(9)).toBe('critical');
    expect(healthLevel(0)).toBe('critical');
    expect(healthLevel(-3)).toBe('critical');
  });
});

describe('haloBeads', () => {
  it('draws one pastille per Health', () => {
    expect(haloBeads(30, 30)).toEqual({ count: 30, lit: 30 });
    expect(haloBeads(7, 30)).toEqual({ count: 30, lit: 7 });
  });

  it('clamps the lit pastilles', () => {
    expect(haloBeads(-4, 30)).toEqual({ count: 30, lit: 0 });
    expect(haloBeads(35, 30)).toEqual({ count: 30, lit: 30 });
    expect(haloBeads(5, 0)).toEqual({ count: 0, lit: 0 });
  });

  it('groups Health when the max would crowd the halo', () => {
    expect(haloBeads(60, 60)).toEqual({ count: 30, lit: 30 });
    // 1 Health left still shows one lit pastille.
    expect(haloBeads(1, 60)).toEqual({ count: 30, lit: 1 });
  });
});
