/**
 * A fixed "random" spread for decorative motes: mote n gets `base + ((n × stride + phase) mod span)`.
 * Each property uses a different stride, so neighbouring motes never line up, and every render
 * looks the same.
 */
export interface Spread {
  base?: number;
  stride: number;
  phase?: number;
  span: number;
}

export const spread = ({ base = 0, stride, phase = 0, span }: Spread, mote: number): number =>
  base + ((mote * stride + phase) % span);
