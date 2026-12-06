import { describe, expect, it } from 'vitest';
import {
  LOCAL_MANIFESTATION_IDS,
  isLocalManifestationId,
  nextLocalManifestationId,
} from './local-ids';

describe('the local id pool', () => {
  it('holds only ids the static export writes a page for', () => {
    expect(new Set(LOCAL_MANIFESTATION_IDS).size).toBe(LOCAL_MANIFESTATION_IDS.length);
    for (const id of LOCAL_MANIFESTATION_IDS) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it('recognises its own ids and nothing else', () => {
    expect(isLocalManifestationId('w1')).toBe(true);
    expect(isLocalManifestationId('../../etc')).toBe(false);
    expect(isLocalManifestationId('w99')).toBe(false);
  });

  it('hands out the lowest free slot', () => {
    expect(nextLocalManifestationId([])).toBe('w1');
    expect(nextLocalManifestationId(['w1', 'w2'])).toBe('w3');
    expect(nextLocalManifestationId(['w2'])).toBe('w1');
  });

  it('says so when every slot is taken, rather than inventing one', () => {
    expect(nextLocalManifestationId([...LOCAL_MANIFESTATION_IDS])).toBeNull();
  });
});
