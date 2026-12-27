import { en } from './en.js';
import { uk, type Texts } from './uk.js';

export type { Texts };
export type Language = 'uk' | 'en';

/** By the language of the user's Telegram. Same rule as in the Sims bot: Ukrainian and Russian get uk, the rest en */
export function textsFor(languageCode?: string): Texts {
  return !languageCode || /^(uk|ru)\b/i.test(languageCode) ? uk : en;
}
