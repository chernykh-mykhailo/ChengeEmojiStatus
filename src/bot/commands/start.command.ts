import type { CommandContext, Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import type { UserService } from '../../services/user.service.js';
import { env } from '../../config/env.js';
import { textsFor } from '../../locales/index.js';

export function registerStartCommand(userService: UserService) {
  return async (ctx: CommandContext<Context>) => {
    if (!ctx.from) return;

    userService.getOrCreateUser({
      telegramId: ctx.from.id,
      username: ctx.from.username,
      firstName: ctx.from.first_name,
    });

    const t = textsFor(ctx.from.language_code).bot;
    const keyboard = new InlineKeyboard().webApp(t.openSettings, env.WEBAPP_URL);

    await ctx.reply(t.start(ctx.from.first_name), {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  };
}
