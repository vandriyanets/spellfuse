import { audioOut } from './engine';

/**
 * Background music: the tracks in public/music in a shuffled order, with a short quiet gap and a
 * fade-in between them. Plays through Web Audio, so the master volume and mute apply. Starts with
 * the first user gesture, like all sound, and pauses while muted, at zero volume or in a hidden tab.
 */
export const TRACKS = [
  'beneath-the-elder-branch',
  'beneath-the-elder-tree',
  'crossing-the-final-meridian',
  'lanterns-at-twilight',
  'morning-in-the-elder-grove',
  'orbiting-a-ghost-sun',
  'path-to-the-hidden-grove',
] as const;
export const trackFile = (track: string) => `music/${track}.mp3`;

/** Mix level under the slider, so music at 100% still sits under the effects. */
const MIX = 0.5;
const FADE_IN_S = 3;
const RESUME_FADE_S = 0.8;
const GAP_MS = [2500, 7000] as const;

/** Every track once, shuffled, never starting with the one that just played. */
export function shuffleBag(tracks: readonly string[], last?: string, rand = Math.random): string[] {
  const bag = [...tracks];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [bag[i], bag[j]] = [bag[j]!, bag[i]!];
  }
  if (bag.length > 1 && bag[0] === last) [bag[0], bag[1]] = [bag[1]!, bag[0]!];
  return bag;
}

const base = (import.meta.env?.BASE_URL as string | undefined) ?? '/';
let el: HTMLAudioElement | null = null;
let fade: GainNode | null = null;
let bus: GainNode | null = null;
let queue: string[] = [];
let current: string | undefined;
let between = false;
let failures = 0;
let level = { volume: 0.5, muted: false };

function rampIn(seconds: number) {
  if (!fade) return;
  const t = fade.context.currentTime;
  fade.gain.cancelScheduledValues(t);
  fade.gain.setValueAtTime(0, t);
  fade.gain.linearRampToValueAtTime(1, t + seconds);
}

function applyBus() {
  if (bus) bus.gain.value = MIX * level.volume;
}

function audible() {
  return !level.muted && level.volume > 0 && !document.hidden;
}

/** Play or pause to match the volume, mute and tab visibility. */
function sync() {
  if (!el || between || !el.src) return;
  if (audible() && el.paused) {
    rampIn(el.currentTime > 0 ? RESUME_FADE_S : FADE_IN_S);
    void el.play().catch(() => {});
  } else if (!audible() && !el.paused) el.pause();
}

function next() {
  between = false;
  if (!el) return;
  if (queue.length === 0) queue = shuffleBag(TRACKS, current);
  current = queue.shift()!;
  el.src = `${base}${trackFile(current)}`;
  sync();
}

/** A few seconds of quiet, then the next track. */
function rest(ms: number) {
  between = true;
  window.setTimeout(next, ms);
}

function setup(): boolean {
  if (el) return true;
  const out = audioOut();
  if (!out || typeof Audio === 'undefined') return false;
  el = new Audio();
  el.preload = 'auto';
  fade = out.ctx.createGain();
  bus = out.ctx.createGain();
  out.ctx.createMediaElementSource(el).connect(fade).connect(bus).connect(out.master);
  applyBus();
  el.addEventListener('playing', () => {
    failures = 0;
  });
  el.addEventListener('ended', () => rest(GAP_MS[0] + Math.random() * (GAP_MS[1] - GAP_MS[0])));
  // A track that won't load is skipped; once every track has failed in a row, the music stops.
  el.addEventListener('error', () => {
    if (++failures < TRACKS.length) rest(500);
  });
  document.addEventListener('visibilitychange', sync);
  return true;
}

/** Call from a user gesture (safe to call on every one): starts the music on the first. */
export function startMusic() {
  if (!setup()) return;
  if (current === undefined) next();
  else sync();
}

/** Music volume (0..1) and mute; pausing at zero saves decoding a track nobody hears. */
export function setMusicLevel(volume: number, muted: boolean) {
  level = { volume, muted };
  applyBus();
  sync();
}
