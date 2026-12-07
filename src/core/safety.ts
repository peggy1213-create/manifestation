import { defaultLocale, isLocale, type Locale } from '@/i18n/routing';

/**
 * Where to point someone who writes about self-harm, and the small check that
 * decides when to.
 *
 * This is self-help, not therapy. A phone number is only useful where it can
 * actually be dialled: showing Taiwan's 安心專線 to a reader in Berlin is worse
 * than showing nothing, so the resource is chosen per locale and never
 * hardcoded. Add a region here before shipping the app there.
 *
 * The check itself runs in the reader's own browser, on text that never leaves
 * it. Nothing is logged, nothing is counted, and nothing is sent — the only
 * effect a match can have is that a calm card appears on screen.
 */
export interface Helpline {
  /** What it is called, in the language of the people who answer it. */
  name: string;
  /** A number to dial, where one covers the whole region. */
  phone?: string;
  /** A directory or service page, for a locale no single number fits. */
  href?: string;
  /** True when someone answers at any hour. */
  roundTheClock: boolean;
}

const helplines: Record<Locale, readonly Helpline[]> = {
  'zh-TW': [
    { name: '安心專線', phone: '1925', roundTheClock: true },
    { name: '生命線', phone: '1995', roundTheClock: true },
  ],
  en: [
    // English is read worldwide, so no single country's number belongs here.
    // Find A Helpline lists vetted services country by country.
    { name: 'Find A Helpline', href: 'https://findahelpline.com', roundTheClock: false },
  ],
};

export function helplinesFor(locale: string): readonly Helpline[] {
  return helplines[isLocale(locale) ? locale : defaultLocale];
}

/** Every helpline must give a person at least one way to reach it. */
export function isReachable(line: Helpline): boolean {
  return Boolean(line.phone ?? line.href);
}

/**
 * Phrases that mean someone may be talking about ending their life or hurting
 * themselves.
 *
 * Deliberately phrases rather than single words: 「死」 alone catches 「死線」
 * and 「笑死」, and an app that shows a crisis card every time someone writes
 * 「忙死了」 teaches people to ignore it. The list errs towards a few false
 * positives over a miss, because the cost of a false positive is one gentle
 * card that can be dismissed.
 */
const riskPhrases: readonly string[] = [
  // zh-TW
  '自殺',
  '自殘',
  '自我傷害',
  '傷害自己',
  '想死',
  '不想活',
  '活不下去',
  '不想活下去',
  '活著沒意義',
  '結束生命',
  '結束自己的生命',
  '了結自己',
  '消失算了',
  '從世界上消失',
  // English
  'suicide',
  'suicidal',
  'kill myself',
  'killing myself',
  'end my life',
  'ending my life',
  'take my own life',
  'self-harm',
  'self harm',
  'harm myself',
  'hurt myself',
  'cut myself',
  'cutting myself',
  'want to die',
  'wish i was dead',
  'better off dead',
  "don't want to live",
  'do not want to live',
  'no reason to live',
];

/**
 * True when `text` reads as though it may be about self-harm.
 *
 * Runs on every keystroke in the browser, so it stays a plain substring scan:
 * no network, no storage, no record that it ever returned true.
 */
export function mentionsSelfHarm(text: string): boolean {
  if (!text) return false;
  const haystack = text.toLowerCase().replace(/[’‘]/g, "'");
  return riskPhrases.some((phrase) => haystack.includes(phrase));
}
