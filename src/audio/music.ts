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
/** Quiet between two tracks, in milliseconds (random in this range). */
const GAP_MS = { min: 2500, max: 7000 } as const;
/** Pause before trying the next track after one fails to load. */
const RETRY_DELAY_MS = 500;

/** Every track once, shuffled, never starting with the one that just played. */
function swap(items: string[], first: number, second: number): void {
  const held = items[first];
  const other = items[second];
  if (held !== undefined && other !== undefined) {
    items[first] = other;
    items[second] = held;
  }
}

export function shuffleBag(tracks: readonly string[], last?: string, rand = Math.random): string[] {
  const bag = [...tracks];
  for (let index = bag.length - 1; index > 0; index--) {
    swap(bag, index, Math.floor(rand() * (index + 1)));
  }
  if (bag.length > 1 && bag[0] === last) {
    swap(bag, 0, 1);
  }
  return bag;
}

const baseUrl = (import.meta.env?.BASE_URL as string | undefined) ?? '/';
let player: HTMLAudioElement | null = null;
let fade: GainNode | null = null;
let bus: GainNode | null = null;
let queue: string[] = [];
let current: string | undefined;
let between = false;
let failures = 0;
let level = { volume: 0.5, muted: false };

function rampIn(seconds: number): void {
  if (!fade) {
    return;
  }
  const startsAt = fade.context.currentTime;
  fade.gain.cancelScheduledValues(startsAt);
  fade.gain.setValueAtTime(0, startsAt);
  fade.gain.linearRampToValueAtTime(1, startsAt + seconds);
}

function applyBus(): void {
  if (bus) {
    bus.gain.value = MIX * level.volume;
  }
}

function audible(): boolean {
  return !level.muted && level.volume > 0 && !document.hidden;
}

/** Play or pause to match the volume, mute and tab visibility. */
function sync(): void {
  if (!player || between || !player.src) {
    return;
  }
  if (audible() && player.paused) {
    rampIn(player.currentTime > 0 ? RESUME_FADE_S : FADE_IN_S);
    void player.play().catch(() => undefined);
  } else if (!audible() && !player.paused) {
    player.pause();
  }
}

function next(): void {
  between = false;
  if (!player) {
    return;
  }
  if (queue.length === 0) {
    queue = shuffleBag(TRACKS, current);
  }
  current = queue.shift();
  if (current !== undefined) {
    player.src = `${baseUrl}${trackFile(current)}`;
  }
  sync();
}

/** A few seconds of quiet, then the next track. */
function rest(ms: number): void {
  between = true;
  window.setTimeout(next, ms);
}

function setup(): boolean {
  if (player) {
    return true;
  }
  const out = audioOut();
  if (!out || typeof Audio === 'undefined') {
    return false;
  }
  const created = new Audio();
  player = created;
  created.preload = 'auto';
  fade = out.ctx.createGain();
  bus = out.ctx.createGain();
  out.ctx.createMediaElementSource(created).connect(fade).connect(bus).connect(out.master);
  applyBus();
  created.addEventListener('playing', () => {
    failures = 0;
  });
  created.addEventListener('ended', () => rest(GAP_MS.min + Math.random() * (GAP_MS.max - GAP_MS.min)));
  // A track that won't load is skipped; once every track has failed in a row, the music stops.
  created.addEventListener('error', () => {
    failures++;
    if (failures < TRACKS.length) {
      rest(RETRY_DELAY_MS);
    }
  });
  document.addEventListener('visibilitychange', sync);
  return true;
}

/** Call from a user gesture (safe to call on every one): starts the music on the first. */
export function startMusic(): void {
  if (!setup()) {
    return;
  }
  if (current === undefined) {
    next();
  } else {
    sync();
  }
}

/** Music volume (0..1) and mute; pausing at zero saves decoding a track nobody hears. */
export function setMusicLevel(volume: number, muted: boolean): void {
  level = { volume, muted };
  applyBus();
  sync();
}
