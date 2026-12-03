import { describe, expect, it } from 'vitest';
import { locales } from '@/i18n/routing';
import { isReachable, safetyResourceFor } from './safety';

describe('safetyResourceFor', () => {
  it('gives Taiwan readers a number they can dial', () => {
    const resource = safetyResourceFor('zh-TW');
    expect(resource.name).toBe('安心專線');
    expect(resource.phone).toBe('1925');
    expect(resource.roundTheClock).toBe(true);
  });

  it('does not give English readers a single country phone number', () => {
    // English is read worldwide; a local number would be unusable or wrong.
    expect(safetyResourceFor('en').phone).toBeUndefined();
    expect(safetyResourceFor('en').href).toBeTruthy();
  });

  it('falls back rather than returning nothing for an unknown locale', () => {
    expect(isReachable(safetyResourceFor('fr'))).toBe(true);
    expect(isReachable(safetyResourceFor(''))).toBe(true);
  });

  it('has a reachable resource for every locale we ship', () => {
    for (const locale of locales) {
      expect(isReachable(safetyResourceFor(locale))).toBe(true);
    }
  });
});
