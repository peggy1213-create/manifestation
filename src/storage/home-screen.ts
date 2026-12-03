import type { Preferences } from './schema';

/**
 * iOS Safari clears a site's localStorage after about seven unused days, and a
 * page added to the Home Screen gets its own longer-lived storage. So on iOS
 * Safari, and only there, the app offers one gentle note: 加入主畫面，資料比較不會不見.
 *
 * It is shown once ever. The copy lives under `storage.homeScreen.*` in both
 * locales, including the warning that the two places keep separate data, so a
 * person who writes in Safari and then opens the Home Screen app does not
 * think their 足跡 are gone.
 */
export interface HomeScreenEnvironment {
  userAgent: string;
  /** navigator.platform, which iPadOS still reports as MacIntel. */
  platform: string;
  maxTouchPoints: number;
  /** navigator.standalone on iOS, or display-mode: standalone elsewhere. */
  standalone: boolean;
}

/** Reads what the browser will say, or null during a server render. */
export function readHomeScreenEnvironment(): HomeScreenEnvironment | null {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return null;
  const nav = navigator as Navigator & { standalone?: boolean };
  const displayMode =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return {
    userAgent: nav.userAgent ?? '',
    platform: nav.platform ?? '',
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    standalone: nav.standalone === true || displayMode,
  };
}

export function isIos(environment: HomeScreenEnvironment): boolean {
  if (/iPhone|iPad|iPod/.test(environment.userAgent)) return true;
  // iPadOS 13+ asks for desktop pages and calls itself a Mac; only the touch
  // points give it away.
  return /Mac/.test(environment.platform) && environment.maxTouchPoints > 1;
}

/**
 * True for Safari itself. Every iOS browser runs on WebKit, but Chrome,
 * Firefox, Edge and Opera on iOS cannot add a page to the Home Screen from
 * their own share sheet, so the guide would be wrong for them.
 */
export function isIosSafari(environment: HomeScreenEnvironment): boolean {
  if (!isIos(environment)) return false;
  if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(environment.userAgent)) return false;
  return /Safari/.test(environment.userAgent);
}

export function isStandalone(environment: HomeScreenEnvironment): boolean {
  return environment.standalone;
}

/** Shown on iOS Safari, outside the Home Screen app, once ever. */
export function shouldShowHomeScreenGuide(
  environment: HomeScreenEnvironment | null,
  preferences: Preferences,
): boolean {
  if (!environment) return false;
  if (preferences.homeScreenGuideSeenAt !== null) return false;
  if (isStandalone(environment)) return false;
  return isIosSafari(environment);
}

/**
 * The guide's copy keys, in the order they are read: the title, the two steps
 * from the share sheet, and the note that the two places keep separate data.
 */
export const HOME_SCREEN_GUIDE_KEYS = [
  'storage.homeScreen.title',
  'storage.homeScreen.step1',
  'storage.homeScreen.step2',
  'storage.homeScreen.separate',
] as const;
