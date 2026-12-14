import type { Element } from '../content/schema';
import { type Bus, CUE_IDS, CUES, type CueDef, type CueId, cueFile, ELEMENT_TINT } from './cues';

/**
 * Sound playback on the Web Audio API: buses with their own volume, random variants and pitch,
 * element tints, voice limits. Silent until the first user gesture (browser autoplay rules) and
 * anywhere without Web Audio (tests, Node scripts).
 */
export interface AudioLevels {
  /** 0..1 each. */
  master: number;
  sfx: number;
  ui: number;
  muted: boolean;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buses = new Map<Bus, GainNode>();
let levels: AudioLevels = { master: 0.8, sfx: 1, ui: 1, muted: false };
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const voices = new Map<CueId, number>();
const lastStart = new Map<CueId, number>();
const base = (import.meta.env?.BASE_URL as string | undefined) ?? '/';

function context(): AudioContext | null {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.connect(ctx.destination);
  for (const bus of ['sfx', 'ui'] as const) {
    const g = ctx.createGain();
    g.connect(master);
    buses.set(bus, g);
  }
  applyLevels();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void ctx?.suspend();
    else void ctx?.resume();
  });
  return ctx;
}

function applyLevels() {
  if (!master) return;
  master.gain.value = levels.muted ? 0 : levels.master;
  buses.get('sfx')!.gain.value = levels.sfx;
  buses.get('ui')!.gain.value = levels.ui;
}

/** Where the music player plugs in (under the master volume); null without Web Audio. */
export function audioOut(): { ctx: AudioContext; master: GainNode } | null {
  const c = context();
  return c && master ? { ctx: c, master } : null;
}

export function setAudioLevels(next: AudioLevels) {
  levels = next;
  applyLevels();
}

function load(path: string): Promise<AudioBuffer | null> {
  let p = buffers.get(path);
  if (!p) {
    p = fetch(`${base}${path}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((data) => ctx!.decodeAudioData(data))
      .catch(() => null);
    buffers.set(path, p);
  }
  return p;
}

/** Call from a user gesture: starts audio and preloads every sound. */
export function unlockAudio() {
  const c = context();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  for (const id of CUE_IDS) for (let i = 0; i < CUES[id].variants; i++) void load(cueFile(id, i));
}

export interface PlayOptions {
  element?: Element;
  delayMs?: number;
  /** Extra gain on top of the cue's volume. */
  gain?: number;
}

export function playCue(id: CueId, opts: PlayOptions = {}) {
  const c = ctx;
  if (c?.state !== 'running' || levels.muted) return;
  const cue: CueDef = CUES[id];
  const now = performance.now() + (opts.delayMs ?? 0);
  if (cue.cooldownMs && now - (lastStart.get(id) ?? -Infinity) < cue.cooldownMs) return;
  if ((voices.get(id) ?? 0) >= (cue.maxVoices ?? 4)) return;
  lastStart.set(id, now);
  voices.set(id, (voices.get(id) ?? 0) + 1);
  const variant = Math.floor(Math.random() * cue.variants);
  void load(cueFile(id, variant)).then((buf) => {
    if (!buf) return voices.set(id, Math.max(0, (voices.get(id) ?? 1) - 1));
    const src = c.createBufferSource();
    src.buffer = buf;
    const tint = cue.tinted && opts.element ? ELEMENT_TINT[opts.element] : undefined;
    const jitter = 1 + (Math.random() * 2 - 1) * (cue.jitter ?? 0);
    src.playbackRate.value = (cue.rate ?? 1) * (tint?.rate ?? 1) * jitter;
    const gain = c.createGain();
    gain.gain.value = cue.volume * (opts.gain ?? 1);
    let node: AudioNode = src;
    if (tint?.lowpass) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = tint.lowpass;
      node.connect(f);
      node = f;
    }
    node.connect(gain);
    gain.connect(buses.get(cue.bus)!);
    src.onended = () => voices.set(id, Math.max(0, (voices.get(id) ?? 1) - 1));
    src.start(c.currentTime + (opts.delayMs ?? 0) / 1000);
  });
}
