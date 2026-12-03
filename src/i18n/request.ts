import { getRequestConfig } from 'next-intl/server';
import messages from '../../messages/zh-TW.json';

/**
 * zh-TW is the only locale, so there is no locale segment in the route and no
 * negotiation. Keeping the config here means copy still lives in
 * messages/zh-TW.json and is reached through next-intl, as CLAUDE.md requires.
 */
export const locale = 'zh-TW';
export const timeZone = 'Asia/Taipei';

export default getRequestConfig(async () => ({
  locale,
  timeZone,
  messages,
}));
