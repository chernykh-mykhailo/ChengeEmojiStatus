import type { Context, MiddlewareFn } from 'grammy';
import type { UserService } from '../../services/user.service.js';
import { textsFor } from '../../locales/index.js';

export function createEmojiCaptureHandler(userService: UserService): MiddlewareFn<Context> {
  return async (ctx, next) => {
    const message = ctx.message;
    if (!message || !ctx.from) {
      return next();
    }

    const entities = message.entities ?? message.caption_entities ?? [];
    const customEmojiEntities = entities.filter(
      (e): e is typeof e & { custom_emoji_id: string } =>
        e.type === 'custom_emoji' && Boolean(e.custom_emoji_id)
    );

    if (customEmojiEntities.length === 0) {
      return next();
    }

    // Ensure user exists
    userService.getOrCreateUser({
      telegramId: ctx.from.id,
      username: ctx.from.username,
      firstName: ctx.from.first_name,
    });

    let addedCount = 0;
    const addedIds: string[] = [];

    for (const entity of customEmojiEntities) {
      try {
        userService.addEmoji(ctx.from.id, entity.custom_emoji_id);
        addedCount++;
        addedIds.push(entity.custom_emoji_id);
      } catch {
        // Already exists or invalid, ignore duplicate
      }
    }

    if (addedCount > 0) {
      await ctx.reply(
        textsFor(ctx.from.language_code).bot.emojisAdded(
          addedCount,
          addedIds.map((id) => `<code>${id}</code>`).join(', ')
        ),
        { parse_mode: 'HTML' }
      );
    }

    return next();
  };
}
