import { describe, expect, it } from 'vitest';

import { displayName } from './display-name';

describe('displayName', () => {
  it('uses the full name when there is one', () => {
    expect(displayName({ firstName: 'Sandro', lastName: 'Iobidze', username: 'p4ndro' })).toBe('Sandro Iobidze');
    expect(displayName({ firstName: ' Sandro ', lastName: null, username: null })).toBe('Sandro');
  });

  it('falls back to the username, then to a neutral name', () => {
    expect(displayName({ firstName: null, lastName: null, username: 'p4ndro' })).toBe('p4ndro');
    expect(displayName({ firstName: '  ', lastName: null, username: null })).toBe('New member');
  });

  it('never exceeds the length the database allows', () => {
    expect(displayName({ firstName: 'a'.repeat(100), lastName: null, username: null })).toHaveLength(60);
  });
});
