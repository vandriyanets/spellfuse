import { RATE } from '../sfx-wav';

/** What happens after the notes: the room they ring in, and a clean ending. */

/** A small Freeverb-style room: damped combs into all-passes, mixed in at `wet`. `size` stretches the tail. */
export function reverb(d: Float32Array, wet: number, size = 1) {
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((l) => ({
    buf: new Float32Array(Math.round(l * size)),
    i: 0,
    lp: 0,
  }));
  const alls = [556, 441, 341].map((l) => ({ buf: new Float32Array(l), i: 0 }));
  for (let n = 0; n < d.length; n++) {
    const x = d[n]!;
    let y = 0;
    for (const c of combs) {
      const v = c.buf[c.i]!;
      c.lp = v * 0.7 + c.lp * 0.3;
      c.buf[c.i] = x + c.lp * 0.82;
      c.i = (c.i + 1) % c.buf.length;
      y += v / combs.length;
    }
    for (const a of alls) {
      const wd = a.buf[a.i]!;
      const w = y + 0.5 * wd;
      a.buf[a.i] = w;
      a.i = (a.i + 1) % a.buf.length;
      y = wd - 0.5 * w;
    }
    d[n] = x + wet * y;
  }
  return d;
}

/** Fades the last `sec` seconds out smoothly, so a reverb tail never stops with a click. */
export function fadeOut(d: Float32Array, sec: number) {
  const n = Math.min(d.length, Math.round(sec * RATE));
  for (let i = 0; i < n; i++) d[d.length - n + i]! *= Math.cos(((i / n) * Math.PI) / 2) ** 2;
  return d;
}
