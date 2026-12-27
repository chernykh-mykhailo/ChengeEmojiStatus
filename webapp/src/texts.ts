import { textsFor } from '../../src/locales/index.js';

/** The texts are shared with the bot: src/locales/uk.ts and en.ts */
const texts = textsFor(window.Telegram?.WebApp.initDataUnsafe?.user?.language_code ?? navigator.language);

export const { app: t, days, everyDay, intl } = texts;

document.documentElement.lang = intl.slice(0, 2);
