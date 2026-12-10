import type { Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import { env } from '../../config/env.js';

export const PACK_LINK = /(?:t\.me\/addemoji\/|tg:\/\/addemoji\?set=)([A-Za-z0-9_]+)/i;

/** A link to an emoji pack sent to the bot: offer to pick emojis from it in the Mini App */
export async function handlePackLink(ctx: Context): Promise<void> {
  const name = ctx.message?.text?.match(PACK_LINK)?.[1];
  if (!name) return;

  const url = new URL(env.WEBAPP_URL);
  url.searchParams.set('pack', name);

  await ctx.reply('📦 Емодзі-пак отримано. Відкрийте його та оберіть, що додати в ротацію.', {
    reply_markup: new InlineKeyboard().webApp('✨ Обрати емодзі', url.toString()),
  });
}
