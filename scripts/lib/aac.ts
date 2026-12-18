import { execFileSync } from 'node:child_process';

/** Game sounds are short effects: 64 kbit/s AAC is plenty. */
const AAC_BITRATE = 64_000;

/** Encodes a WAV file as AAC in an .m4a container with macOS's `afconvert`. */
export function encodeAac(wavPath: string, m4aPath: string): void {
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', String(AAC_BITRATE), wavPath, m4aPath]);
}
