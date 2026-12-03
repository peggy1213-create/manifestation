import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPersisted, persistData } from './persist';

const original = globalThis.navigator;

function withStorageManager(storage: unknown): void {
  Object.defineProperty(globalThis, 'navigator', {
    value: { storage },
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  Object.defineProperty(globalThis, 'navigator', {
    value: original,
    configurable: true,
    writable: true,
  });
});

describe('persistData', () => {
  it('asks the browser to keep the data', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    withStorageManager({ persist, persisted: vi.fn().mockResolvedValue(false) });
    expect(await persistData()).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('does not ask again when the browser already promised', async () => {
    const persist = vi.fn();
    withStorageManager({ persist, persisted: vi.fn().mockResolvedValue(true) });
    expect(await persistData()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('is false where the browser has no such thing, and never throws', async () => {
    withStorageManager(undefined);
    expect(await persistData()).toBe(false);
    expect(await isPersisted()).toBe(false);

    withStorageManager({
      persist: () => Promise.reject(new Error('no')),
      persisted: () => Promise.reject(new Error('no')),
    });
    expect(await persistData()).toBe(false);
    expect(await isPersisted()).toBe(false);
  });
});
