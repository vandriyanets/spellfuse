/** Renders a boolean as a present/absent data attribute (`data-x=""` or nothing). */
export const flag = (present: unknown): '' | undefined => (present ? '' : undefined);
