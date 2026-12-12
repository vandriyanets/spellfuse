/** Renders a boolean as a present/absent data attribute (`data-x=""` or nothing). */
export const flag = (on: unknown): '' | undefined => (on ? '' : undefined);
