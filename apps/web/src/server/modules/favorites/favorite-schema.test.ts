import { favoriteSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

describe('favoriteSchema', () => {
  it('marks or unmarks with a plain true or false', () => {
    expect(favoriteSchema.safeParse({ on: true }).success).toBe(true);
    expect(favoriteSchema.safeParse({ on: false }).success).toBe(true);
  });

  it('refuses anything else, including extra fields', () => {
    expect(favoriteSchema.safeParse({ on: 'yes' }).success).toBe(false);
    expect(favoriteSchema.safeParse({}).success).toBe(false);
    expect(favoriteSchema.safeParse({ on: true, userId: 'x' }).success).toBe(false);
  });
});
