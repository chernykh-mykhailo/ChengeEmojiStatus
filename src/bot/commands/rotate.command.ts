import type { CommandContext, Context } from 'grammy';
import type { EmojiService } from '../../services/emoji.service.js';
import { rotationError } from '../../services/emoji.service.js';
import type { UserService } from '../../services/user.service.js';

export function registerRotateCommand(userService: UserService, emojiService: EmojiService) {
  return async (ctx: CommandContext<Context>) => {
    if (!ctx.from) return;

    const t = userService.textsOf(ctx.from);
    await ctx.reply(t.bot.rotating);
    const result = await emojiService.rotateUserEmoji(ctx.from.id);

    if (result.success) {
      await ctx.reply(t.bot.rotated(result.customEmojiId), {
        parse_mode: 'HTML',
      });
    } else {
      await ctx.reply(t.bot.rotateFailed(rotationError(result.error, t)), {
        parse_mode: 'HTML',
      });
    }
  };
}
