import { defaultLocale, isLocale, type Locale } from '@/i18n/routing';

/**
 * Where to point someone who writes about self-harm. This is self-help, not
 * therapy, and a phone number is only useful where it can actually be dialled:
 * showing Taiwan's 安心專線 to someone in Berlin is worse than showing nothing.
 * So the resource is chosen per locale, never hardcoded.
 *
 * Add a region here before shipping the app there, rather than letting someone
 * fall back to a number they cannot call.
 */
export interface SafetyResource {
  /** What to call it, in its own language. */
  name: string;
  /** A number to dial, where one covers the whole region. */
  phone?: string;
  /** A directory or service page, used when no single number fits. */
  href?: string;
  /** True when the resource is reachable at any hour. */
  roundTheClock: boolean;
}

const resources: Record<Locale, SafetyResource> = {
  'zh-TW': {
    name: '安心專線',
    phone: '1925',
    roundTheClock: true,
  },
  en: {
    // English is read worldwide, so no single country's number belongs here.
    // Find A Helpline lists vetted services by country.
    name: 'Find A Helpline',
    href: 'https://findahelpline.com',
    roundTheClock: false,
  },
};

export function safetyResourceFor(locale: string): SafetyResource {
  return resources[isLocale(locale) ? locale : defaultLocale];
}

/** Every resource must give a person at least one way to reach it. */
export function isReachable(resource: SafetyResource): boolean {
  return Boolean(resource.phone ?? resource.href);
}
