import { type Bus, CUE_IDS, CUES, cueFile } from './cues';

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

const DEFAULT_MASTER_VOLUME = 0.8;

let audioContext: AudioContext | null = null;
let master: GainNode | null = null;
export const buses = new Map<Bus, GainNode>();
export let levels: AudioLevels = { master: DEFAULT_MASTER_VOLUME, sfx: 1, ui: 1, muted: false };
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const baseUrl = (import.meta.env?.BASE_URL as string | undefined) ?? '/';

function context(): AudioContext | null {
  if (audioContext) {
    return audioContext;
  }
  const AudioContextClass = globalThis.AudioContext;
  if (!AudioContextClass) {
    return null;
  }
  const created = new AudioContextClass();
  audioContext = created;
  master = created.createGain();
  master.connect(created.destination);
  for (const bus of ['sfx', 'ui'] as const) {
    const busGain = created.createGain();
    busGain.connect(master);
    buses.set(bus, busGain);
  }
  applyLevels();
  document.addEventListener('visibilitychange', () => {
    void (document.hidden ? created.suspend() : created.resume());
  });
  return created;
}

function applyLevels(): void {
  if (!master) {
    return;
  }
  master.gain.value = levels.muted ? 0 : levels.master;
  for (const [bus, busGain] of buses) {
    busGain.gain.value = levels[bus];
  }
}

/** Where the music player plugs in (under the master volume); null without Web Audio. */
export function audioOut(): { ctx: AudioContext; master: GainNode } | null {
  const created = context();
  return created && master ? { ctx: created, master } : null;
}

export function setAudioLevels(next: AudioLevels): void {
  levels = next;
  applyLevels();
}

export function load(path: string): Promise<AudioBuffer | null> {
  let pending = buffers.get(path);
  if (!pending) {
    pending = fetch(`${baseUrl}${path}`)
      .then((response) =>
        response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText)),
      )
      .then((data) => audioContext?.decodeAudioData(data) ?? null)
      .catch(() => null);
    buffers.set(path, pending);
  }
  return pending;
}

/** Call from a user gesture: starts audio and preloads every sound. */
export function unlockAudio(): void {
  const created = context();
  if (!created) {
    return;
  }
  if (created.state === 'suspended') {
    void created.resume();
  }
  for (const id of CUE_IDS) {
    for (let variant = 0; variant < CUES[id].variants; variant++) {
      void load(cueFile(id, variant));
    }
  }
}

/** The running audio context, or null before the first user gesture (and without Web Audio). */
export const runningContext = (): AudioContext | null => audioContext;

export { type PlayOptions, playCue } from './playback';
