/** Spacing on a 4/8 point grid and a deliberately short type scale. */
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;

export const type = {
  largeTitle: { fontSize: 34, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '700' },
  body: { fontSize: 17 },
  secondary: { fontSize: 15 },
  caption: { fontSize: 13 },
} as const;

export const radius = { s: 10, m: 14 } as const;

/** Minimum touch target. */
export const TOUCH = 44;
