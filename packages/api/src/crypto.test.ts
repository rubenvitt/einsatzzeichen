import { describe, expect, it, vi } from 'vitest';

import { randomHandle } from './crypto.js';

describe('randomHandle', () => {
  it('maps every byte value onto the 32 readable characters', () => {
    const seen = new Set<string>();
    for (let start = 0; start < 256; start += 4) {
      const spy = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
        const bytes = array as Uint8Array;
        bytes.set([start, start + 1, start + 2, start + 3]);
        return array;
      });
      for (const character of randomHandle()) seen.add(character);
      spy.mockRestore();
    }
    expect(seen.size).toBe(32);
    expect([...seen].join('')).not.toMatch(/[01IO]/);
  });

  it('returns four characters', () => {
    expect(randomHandle()).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
  });
});
