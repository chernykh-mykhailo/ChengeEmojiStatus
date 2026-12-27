import { UserRepository } from '../database/repositories/user.repository.js';
import { EmojiRepository } from '../database/repositories/emoji.repository.js';
import { LogRepository } from '../database/repositories/log.repository.js';
import type { User, EmojiItem, UpdateSettingsInput, RotationLog } from '../types/index.js';
import { textsFor, type Language, type Texts } from '../locales/index.js';

export class AlreadyAddedError extends Error {}

export class UserService {
  constructor(
    private userRepo: UserRepository,
    private emojiRepo: EmojiRepository,
    private logRepo: LogRepository
  ) {}

  public getOrCreateUser(data: { telegramId: number; username?: string | null; firstName: string }): User {
    return this.userRepo.upsert(data);
  }

  public getUser(telegramId: number): User | null {
    return this.userRepo.getById(telegramId);
  }

  /** In the language picked with /language, else in the language of the user's Telegram */
  public textsOf(from: { id: number; language_code?: string }): Texts {
    return textsFor(this.userRepo.getById(from.id)?.language ?? from.language_code);
  }

  public setLanguage(telegramId: number, language: Language): void {
    this.userRepo.setLanguage(telegramId, language);
  }

  public updateAccess(telegramId: number, granted: boolean): void {
    this.userRepo.setAccessGranted(telegramId, granted);
  }

  public updateSettings(telegramId: number, settings: UpdateSettingsInput): User | null {
    return this.userRepo.updateSettings(telegramId, settings);
  }

  public getUserEmojis(userId: number): EmojiItem[] {
    return this.emojiRepo.getByUserId(userId);
  }

  public addEmoji(userId: number, customEmojiId: string, label?: string | null): EmojiItem {
    if (this.emojiRepo.exists(userId, customEmojiId)) {
      throw new AlreadyAddedError(`Emoji ${customEmojiId} is already in the list`);
    }
    return this.emojiRepo.add(userId, customEmojiId, label);
  }

  /** Adds several emojis at once, skipping the ones already in the list */
  public addEmojis(userId: number, items: { customEmojiId: string; label?: string }[]): EmojiItem[] {
    const added: EmojiItem[] = [];
    for (const { customEmojiId, label } of items) {
      if (!this.emojiRepo.exists(userId, customEmojiId)) {
        added.push(this.emojiRepo.add(userId, customEmojiId, label));
      }
    }
    return added;
  }

  public removeEmoji(userId: number, emojiId: number): boolean {
    return this.emojiRepo.delete(emojiId, userId);
  }

  public reorderEmojis(userId: number, emojiIdsInOrder: number[]): void {
    this.emojiRepo.reorder(userId, emojiIdsInOrder);
  }

  public getLogs(userId: number, limit = 20): RotationLog[] {
    return this.logRepo.getRecentLogs(userId, limit);
  }
}
