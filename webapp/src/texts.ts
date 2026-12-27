import { textsFor, type Texts } from '../../src/locales/index.js';

/** The texts are shared with the bot: src/locales/uk.ts and en.ts. Read them while rendering: the language may change */
export let t: Texts['app'];
export let days: string[];
export let everyDay: string[];
export let intl: string;

export function setLanguage(code?: string): void {
  ({ app: t, days, everyDay, intl } = textsFor(code));
  document.documentElement.lang = intl.slice(0, 2);
}

// Until the profile says which one was picked in the bot
setLanguage(window.Telegram?.WebApp.initDataUnsafe?.user?.language_code ?? navigator.language);
