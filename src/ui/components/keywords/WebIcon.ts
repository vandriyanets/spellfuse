import { createLucideIcon } from 'lucide-react';

/** A cobweb in Lucide's line style (Lucide has none): spokes and two rings of silk. */
export const WebIcon = createLucideIcon('Web', [
  ['path', { d: 'M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1', key: 'spokes' }],
  ['path', { d: 'M12 6.5l3.9 1.6 1.6 3.9-1.6 3.9-3.9 1.6-3.9-1.6-1.6-3.9 1.6-3.9z', key: 'inner' }],
  ['path', { d: 'M12 3.2l6.2 2.6 2.6 6.2-2.6 6.2-6.2 2.6-6.2-2.6L3.2 12l2.6-6.2z', key: 'outer' }],
]);
