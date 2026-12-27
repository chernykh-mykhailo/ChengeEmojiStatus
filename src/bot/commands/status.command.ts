import type { CommandContext, Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import type { UserService } from '../../services/user.service.js';
import { env } from '../../config/env.js';
import { textsFor, type Texts } from '../../locales/index.js';

function formatLastRotated(dateStr: string | null, texts: Texts): string {
  if (!dateStr) return texts.bot.neverRotated;
  try {
    // If dateStr doesn't have 'Z' or offset, append 'Z' because SQLite CURRENT_TIMESTAMP is UTC
    const utcStr = dateStr.endsWith('Z') || dateStr.includes('+') ? dateStr : `${dateStr.replace(' ', 'T')}Z`;
    const date = new Date(utcStr);
    return new Intl.DateTimeFormat(texts.intl, {
      timeZone: env.APP_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function registerStatusCommand(userService: UserService) {
  return async (ctx: CommandContext<Context>) => {
    if (!ctx.from) return;

    const texts = textsFor(ctx.from.language_code);
    const t = texts.bot;
    const user = userService.getUser(ctx.from.id);
    if (!user) {
      await ctx.reply(t.noProfile);
      return;
    }

    const emojis = userService.getUserEmojis(ctx.from.id);
    const modeLabel = user.rotationMode === 'random' ? t.modeRandom : t.modeSequential;
    const accessLabel = user.accessGranted ? t.accessYes : t.accessNo;
    const statusLabel = user.isRotationEnabled ? t.rotationOn : t.rotationOff;

    const formattedHour = `${user.rotateHour.toString().padStart(2, '0')}:00`;
    let scheduleLabel = '';

    switch (user.frequency) {
      case 'interval':
        scheduleLabel = t.everyHours(user.intervalHours);
        break;
      case 'custom_days': {
        const days = user.targetDays.map((d) => texts.days[d - 1] ?? String(d)).join(', ');
        scheduleLabel = t.onDays(days, formattedHour);
        break;
      }
      case 'weekly': {
        const day = texts.days[user.targetDays[0] - 1] ?? texts.days[0];
        scheduleLabel = t.weekly(day, formattedHour);
        break;
      }
      case 'daily':
      default:
        scheduleLabel = t.daily(formattedHour);
        break;
    }

    const keyboard = new InlineKeyboard().webApp(t.openApp, env.WEBAPP_URL);

    const text = t.status({
      access: accessLabel,
      rotation: statusLabel,
      mode: modeLabel,
      schedule: scheduleLabel,
      count: emojis.length,
      last: formatLastRotated(user.lastRotatedAt, texts),
      zone: env.APP_TIMEZONE,
    });

    await ctx.reply(text, {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  };
}
