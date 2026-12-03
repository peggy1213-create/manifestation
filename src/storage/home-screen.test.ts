import { describe, expect, it } from 'vitest';
import {
  HOME_SCREEN_GUIDE_KEYS,
  isIos,
  isIosSafari,
  isStandalone,
  shouldShowHomeScreenGuide,
  type HomeScreenEnvironment,
} from './home-screen';
import type { Preferences } from './schema';

const unseen: Preferences = { homeScreenGuideSeenAt: null, persistenceAskedAt: null };
const seen: Preferences = {
  homeScreenGuideSeenAt: '2026-12-01T00:00:00.000Z',
  persistenceAskedAt: null,
};

function environment(partial: Partial<HomeScreenEnvironment>): HomeScreenEnvironment {
  return { userAgent: '', platform: '', maxTouchPoints: 0, standalone: false, ...partial };
}

const iphoneSafari = environment({
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  platform: 'iPhone',
  maxTouchPoints: 5,
});

const ipadSafari = environment({
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  platform: 'MacIntel',
  maxTouchPoints: 5,
});

const macSafari = environment({
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  platform: 'MacIntel',
  maxTouchPoints: 0,
});

const chromeOnIos = environment({
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  platform: 'iPhone',
  maxTouchPoints: 5,
});

const androidChrome = environment({
  userAgent:
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  platform: 'Linux armv8l',
  maxTouchPoints: 5,
});

describe('isIos', () => {
  it('knows an iPhone, and an iPad pretending to be a Mac', () => {
    expect(isIos(iphoneSafari)).toBe(true);
    expect(isIos(ipadSafari)).toBe(true);
  });

  it('does not mistake a desktop Mac for one', () => {
    expect(isIos(macSafari)).toBe(false);
    expect(isIos(androidChrome)).toBe(false);
  });
});

describe('isIosSafari', () => {
  it('is Safari on iOS only', () => {
    expect(isIosSafari(iphoneSafari)).toBe(true);
    expect(isIosSafari(ipadSafari)).toBe(true);
  });

  it('leaves the other iOS browsers alone: they cannot add to the Home Screen', () => {
    expect(isIosSafari(chromeOnIos)).toBe(false);
    expect(
      isIosSafari(environment({ userAgent: 'iPhone FxiOS/133.0 Safari', platform: 'iPhone' })),
    ).toBe(false);
    expect(
      isIosSafari(environment({ userAgent: 'iPhone EdgiOS/131.0 Safari', platform: 'iPhone' })),
    ).toBe(false);
  });

  it('is not desktop Safari or Android', () => {
    expect(isIosSafari(macSafari)).toBe(false);
    expect(isIosSafari(androidChrome)).toBe(false);
  });
});

describe('isStandalone', () => {
  it('is true once the page runs from the Home Screen', () => {
    expect(isStandalone(iphoneSafari)).toBe(false);
    expect(isStandalone({ ...iphoneSafari, standalone: true })).toBe(true);
  });
});

describe('shouldShowHomeScreenGuide', () => {
  it('shows it on iOS Safari, in the browser, to someone who has not seen it', () => {
    expect(shouldShowHomeScreenGuide(iphoneSafari, unseen)).toBe(true);
    expect(shouldShowHomeScreenGuide(ipadSafari, unseen)).toBe(true);
  });

  it('is shown once, ever', () => {
    expect(shouldShowHomeScreenGuide(iphoneSafari, seen)).toBe(false);
  });

  it('is not shown inside the Home Screen app: that is where it was sending them', () => {
    expect(shouldShowHomeScreenGuide({ ...iphoneSafari, standalone: true }, unseen)).toBe(false);
  });

  it('is not shown to anyone it would not help', () => {
    expect(shouldShowHomeScreenGuide(androidChrome, unseen)).toBe(false);
    expect(shouldShowHomeScreenGuide(chromeOnIos, unseen)).toBe(false);
    expect(shouldShowHomeScreenGuide(macSafari, unseen)).toBe(false);
  });

  it('is not shown during a server render, where there is no browser to read', () => {
    expect(shouldShowHomeScreenGuide(null, unseen)).toBe(false);
  });
});

describe('HOME_SCREEN_GUIDE_KEYS', () => {
  it('names the title, both steps, and the note about separate data', () => {
    expect(HOME_SCREEN_GUIDE_KEYS).toEqual([
      'storage.homeScreen.title',
      'storage.homeScreen.step1',
      'storage.homeScreen.step2',
      'storage.homeScreen.separate',
    ]);
  });
});
