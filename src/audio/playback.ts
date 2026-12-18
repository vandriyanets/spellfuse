import type { Element } from '../content/schema';
import { CUES, type CueDef, type CueId, cueFile, ELEMENT_TINT, FX_DEFAULTS } from './cues';
import { buses, levels, load, runningContext } from './engine';

const MS_PER_SECOND = 1000;
const voices = new Map<CueId, number>();
const lastStart = new Map<CueId, number>();

export interface PlayOptions {
  element?: Element;
  delayMs?: number;
  /** Extra gain on top of the cue's volume. */
  gain?: number;
}

const releaseVoice = (id: CueId): void => {
  voices.set(id, Math.max(0, (voices.get(id) ?? 1) - 1));
};

/** Cooldown and voice limit: may this cue start now? Claims a voice if so. */
function claimVoice(id: CueId, cue: CueDef, startsAt: number): boolean {
  if (cue.cooldownMs && startsAt - (lastStart.get(id) ?? Number.NEGATIVE_INFINITY) < cue.cooldownMs) {
    return false;
  }
  if ((voices.get(id) ?? 0) >= (cue.maxVoices ?? FX_DEFAULTS.maxVoices)) {
    return false;
  }
  lastStart.set(id, startsAt);
  voices.set(id, (voices.get(id) ?? 0) + 1);
  return true;
}

/** Source → (element low-pass) → gain → bus, with the variant's pitch and the cue's volume. */
function wire(
  output: AudioContext,
  buffer: AudioBuffer,
  cue: CueDef,
  options: PlayOptions,
): AudioBufferSourceNode {
  const source = output.createBufferSource();
  source.buffer = buffer;
  const tint = cue.tinted && options.element ? ELEMENT_TINT[options.element] : undefined;
  const pitchSpread = 1 + (Math.random() * 2 - 1) * (cue.jitter ?? 0);
  source.playbackRate.value = (cue.rate ?? 1) * (tint?.rate ?? 1) * pitchSpread;
  const gain = output.createGain();
  gain.gain.value = cue.volume * (options.gain ?? 1);
  let node: AudioNode = source;
  if (tint?.lowpass) {
    const filter = output.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = tint.lowpass;
    node.connect(filter);
    node = filter;
  }
  node.connect(gain);
  const bus = buses.get(cue.bus);
  if (bus) {
    gain.connect(bus);
  }
  return source;
}

export function playCue(id: CueId, options: PlayOptions = {}): void {
  const output = runningContext();
  if (output?.state !== 'running' || levels.muted) {
    return;
  }
  const cue: CueDef = CUES[id];
  const delayMs = options.delayMs ?? 0;
  if (!claimVoice(id, cue, performance.now() + delayMs)) {
    return;
  }
  const variant = Math.floor(Math.random() * cue.variants);
  void load(cueFile(id, variant)).then((buffer) => {
    if (!buffer) {
      releaseVoice(id);
      return;
    }
    const source = wire(output, buffer, cue, options);
    source.onended = () => releaseVoice(id);
    source.start(output.currentTime + delayMs / MS_PER_SECOND);
  });
}
