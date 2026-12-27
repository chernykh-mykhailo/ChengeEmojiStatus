import type { Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import { env } from '../../config/env.js';
import type { UserService } from '../../services/user.service.js';

export const PACK_LINK = /(?:t\.me\/addemoji\/|tg:\/\/addemoji\?set=)([A-Za-z0-9_]+)/i;

/** A link to an emoji pack sent to the bot: offer to pick emojis from it in the Mini App */
export const createPackLinkHandler = (userService: UserService) => async (ctx: Context): Promise<void> => {
  const name = ctx.message?.text?.match(PACK_LINK)?.[1];
  if (!name || !ctx.from) return;

  const url = new URL(env.WEBAPP_URL);
  url.searchParams.set('pack', name);

  const t = userService.textsOf(ctx.from).bot;
  await ctx.reply(t.packReceived, {
    reply_markup: new InlineKeyboard().webApp(t.pickEmojis, url.toString()),
  });
};
