import type { Bot, CommandContext, Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import type { UserService } from '../../services/user.service.js';
import { textsFor, type Language } from '../../locales/index.js';

const LANGUAGE_BUTTONS = new InlineKeyboard().text('🇺🇦 Українська', 'language:uk').text('🇬🇧 English', 'language:en');

const commandList = (language?: string) => {
  const { commands } = textsFor(language).bot;
  return (Object.keys(commands) as (keyof typeof commands)[]).map((command) => ({ command, description: commands[command] }));
};

/** The menu next to the message field: English unless Telegram is in Ukrainian or Russian */
export async function publishCommands(bot: Bot): Promise<void> {
  await bot.api.setMyCommands(commandList('en'));
  for (const language_code of ['uk', 'ru'] as const) {
    await bot.api.setMyCommands(commandList('uk'), { language_code });
  }
}

export function registerLanguageCommand(userService: UserService) {
  return async (ctx: CommandContext<Context>) => {
    if (!ctx.from) return;
    await ctx.reply(userService.textsOf(ctx.from).bot.pickLanguage, { reply_markup: LANGUAGE_BUTTONS });
  };
}

/** A choice made by hand: Telegram's own language no longer matters */
export function createLanguageChoiceHandler(userService: UserService) {
  return async (ctx: Context) => {
    if (!ctx.from) return;
    const language = ctx.callbackQuery?.data?.split(':')[1] as Language;
    userService.getOrCreateUser({ telegramId: ctx.from.id, username: ctx.from.username, firstName: ctx.from.first_name });
    userService.setLanguage(ctx.from.id, language);

    await ctx.answerCallbackQuery();
    await ctx.editMessageText(textsFor(language).bot.languageSet);
    await ctx.api.setMyCommands(commandList(language), { scope: { type: 'chat', chat_id: ctx.from.id } })
      .catch((err) => console.warn('[Language] Could not update the command menu:', err instanceof Error ? err.message : err));
  };
}
