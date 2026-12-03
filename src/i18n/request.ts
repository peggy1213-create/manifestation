import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;

  return {
    locale,
    // The prerender has no viewer, so it uses UTC and every page is identical
    // for everyone. ViewerTimeZone then re-provides the viewer's real zone in
    // the browser, which is what dates are actually read in. Keep this value
    // in step with SERVER_FALLBACK in src/components/viewer-time-zone.tsx, or
    // the first client render will not match the prerendered HTML.
    timeZone: 'UTC',
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
