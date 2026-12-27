import { GrammyError, type Api } from 'grammy';
import type { User } from '../types/index.js';
import type { Texts } from '../locales/index.js';
import type { SimsService } from './sims.service.js';
import { UserRepository } from '../database/repositories/user.repository.js';
import { EmojiRepository } from '../database/repositories/emoji.repository.js';
import { LogRepository } from '../database/repositories/log.repository.js';

/** One of our own reasons, or what Telegram said */
export type RotationError = 'noUser' | 'noAccess' | 'noEmojis' | { telegram: string };

export type RotationResult =
  | { success: true; customEmojiId: string }
  | { success: false; error: RotationError };

export function rotationError(error: RotationError, texts: Texts): string {
  return typeof error === 'string' ? texts.errors[error] : error.telegram;
}

export class EmojiService {
  constructor(
    private api: Api,
    private userRepo: UserRepository,
    private emojiRepo: EmojiRepository,
    private logRepo: LogRepository,
    private sims: SimsService
  ) {}

  public async setStatus(
    userId: number,
    customEmojiId: string,
    expirationDate?: number
  ): Promise<boolean> {
    try {
      await this.api.raw.setUserEmojiStatus({
        user_id: userId,
        emoji_status_custom_emoji_id: customEmojiId,
        ...(expirationDate ? { emoji_status_expiration_date: expirationDate } : {}),
      });
      return true;
    } catch (err: unknown) {
      // The user took the permission back (USER_PERMISSION_DENIED) or blocked the bot: the app will ask again
      if (err instanceof GrammyError && (err.error_code === 403 || err.description.includes('USER_PERMISSION_DENIED'))) {
        this.userRepo.setAccessGranted(userId, false);
      }
      throw err;
    }
  }

  public async clearStatus(userId: number): Promise<boolean> {
    try {
      await this.api.raw.setUserEmojiStatus({
        user_id: userId,
        emoji_status_custom_emoji_id: '',
      });
      return true;
    } catch (err) {
      console.error(`Failed to clear emoji status for user ${userId}:`, err);
      return false;
    }
  }

  /**
   * The plumbob's turn, right after an own emoji. With both the mood and picked colours on in the Sims bot
   * its turns alternate too: the mood, then a random picked colour. Null = nothing to show, an own emoji goes instead.
   */
  private async simsTurn(user: User, hasOwn: boolean): Promise<{ shown: 'mood' | 'pick'; emojiId: string } | null> {
    if (!user.simsLinked || (user.simsShown && hasOwn)) return null;
    const plumbob = await this.sims.getPlumbob(user.telegramId);
    if (!plumbob?.on) return null;

    const { mood, picks } = plumbob;
    if (mood && (!picks.length || user.simsTurns % 2 === 0)) return { shown: 'mood', emojiId: mood };
    if (!picks.length) return null;
    return { shown: 'pick', emojiId: picks[Math.floor(Math.random() * picks.length)] };
  }

  /** Between the turns: keeps the link up and repaints the plumbob when the mood has changed */
  public async refreshSims(): Promise<void> {
    if (!this.sims.configured) return;
    // Says hello about nobody, so that the Sims bot knows us even when no one is linked yet
    await this.sims.getPlumbob(0);
    for (const { telegramId } of this.userRepo.getAllActiveUsers().filter((u) => u.simsLinked)) {
      const plumbob = await this.sims.getPlumbob(telegramId);
      // Read again: the turn may have passed while the Sims bot was answering
      const user = this.userRepo.getById(telegramId);
      if (!plumbob?.mood || user?.simsShown !== 'mood' || user.simsEmojiId === plumbob.mood) continue;
      try {
        await this.setStatus(telegramId, plumbob.mood);
        this.userRepo.updateSimsEmoji(telegramId, plumbob.mood);
      } catch (err) {
        console.warn(`[Sims] Could not repaint the plumbob for ${telegramId}:`, err instanceof Error ? err.message : err);
      }
    }
  }

  public async rotateUserEmoji(userId: number, durationSeconds?: number): Promise<RotationResult> {
    const user = this.userRepo.getById(userId);
    if (!user) {
      return { success: false, error: 'noUser' };
    }

    if (!user.accessGranted) {
      return { success: false, error: 'noAccess' };
    }

    const emojis = this.emojiRepo.getByUserId(userId);
    const sims = await this.simsTurn(user, emojis.length > 0);
    if (sims) {
      try {
        await this.setStatus(userId, sims.emojiId);
        this.userRepo.updateSimsTurn(userId, sims.shown, sims.emojiId);
        this.logRepo.logRotation(userId, sims.emojiId, 'success');
        return { success: true, customEmojiId: sims.emojiId };
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        this.logRepo.logRotation(userId, sims.emojiId, 'failed', errorMsg);
        return { success: false, error: { telegram: errorMsg } };
      }
    }

    if (emojis.length === 0) {
      return { success: false, error: 'noEmojis' };
    }

    let nextIndex = 0;
    if (user.rotationMode === 'random') {
      if (emojis.length > 1) {
        do {
          nextIndex = Math.floor(Math.random() * emojis.length);
        } while (nextIndex === user.currentEmojiIndex && emojis.length > 1);
      } else {
        nextIndex = 0;
      }
    } else {
      nextIndex = (user.currentEmojiIndex + 1) % emojis.length;
    }

    const targetEmoji = emojis[nextIndex];

    try {
      // Do not set expirationDate: this ensures Telegram keeps the emoji permanently
      // without dropping back to the default star between rotation cycles.
      await this.setStatus(userId, targetEmoji.customEmojiId);

      this.userRepo.updateEmojiIndex(userId, nextIndex);
      this.logRepo.logRotation(userId, targetEmoji.customEmojiId, 'success');

      return { success: true, customEmojiId: targetEmoji.customEmojiId };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.logRepo.logRotation(userId, targetEmoji.customEmojiId, 'failed', errorMsg);
      return { success: false, error: { telegram: errorMsg } };
    }
  }
}
