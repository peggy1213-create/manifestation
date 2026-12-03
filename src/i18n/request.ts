import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;

  return {
    locale,
    // Deliberately not a fixed zone. Pages are prerendered once and served to
    // every country, so anything date-shaped must be worked out in the
    // viewer's own zone on the client — see src/core/today.ts. Leaving this
    // as UTC keeps the prerendered output the same for everyone.
    timeZone: 'UTC',
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
