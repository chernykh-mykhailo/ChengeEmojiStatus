import { GrammyError, type Api } from 'grammy';
import type { PackRepository } from '../database/repositories/pack.repository.js';
import type { EmojiImageService } from './emoji-image.service.js';
import type { PackDetails, PackSummary } from '../types/index.js';

export class PackError extends Error {
  constructor(message: string, public status: 400 | 404 | 502) {
    super(message);
  }
}

export class PackService {
  constructor(
    private api: Api,
    private packRepo: PackRepository,
    private emojiImageService: EmojiImageService
  ) {}

  /** An emoji pack with all its emojis. Opening a pack remembers it for the user. */
  public async openPack(userId: number, name: string): Promise<PackDetails> {
    const set = await this.fetchSet(name);
    if (set.sticker_type !== 'custom_emoji') {
      throw new PackError('Це пак стікерів. Для статусу потрібен емодзі-пак.', 400);
    }

    const emojis = set.stickers.flatMap((sticker) => {
      if (!sticker.custom_emoji_id) return [];
      // The thumbnail is already known here, so previews need no extra lookup
      if (sticker.thumbnail) {
        this.emojiImageService.rememberThumbnail(sticker.custom_emoji_id, sticker.thumbnail.file_id);
      }
      return [{
        customEmojiId: sticker.custom_emoji_id,
        emoji: sticker.emoji ?? '❔',
        // in the Bot API, but missing from the installed typings
        needsRepainting: 'needs_repainting' in sticker && sticker.needs_repainting === true,
      }];
    });

    this.packRepo.save(userId, { name: set.name, title: set.title });
    return { name: set.name, title: set.title, emojis };
  }

  /**
   * Packs the user has opened before, plus the packs their rotation emojis come from.
   * Telegram does not let a bot list the packs a user has installed.
   */
  public async listPacks(userId: number, rotationEmojiIds: string[]): Promise<PackSummary[]> {
    try {
      await this.rememberPacksOf(userId, rotationEmojiIds);
    } catch (err) {
      console.error('[Packs] Could not look up packs of rotation emojis:', err);
    }
    return this.packRepo.getByUserId(userId);
  }

  private async rememberPacksOf(userId: number, emojiIds: string[]): Promise<void> {
    if (emojiIds.length === 0) return;
    const known = new Set(this.packRepo.getByUserId(userId).map((pack) => pack.name));
    // Telegram accepts at most 200 IDs per call
    const stickers = await this.api.getCustomEmojiStickers(emojiIds.slice(0, 200));
    const unknown = new Set(
      stickers.flatMap((s) => (s.set_name && !known.has(s.set_name) ? [s.set_name] : []))
    );
    for (const name of unknown) {
      const set = await this.fetchSet(name);
      this.packRepo.save(userId, { name: set.name, title: set.title });
    }
  }

  private async fetchSet(name: string) {
    try {
      return await this.api.getStickerSet(name);
    } catch (err) {
      if (err instanceof GrammyError && err.error_code === 400) {
        throw new PackError('Такого паку немає. Перевірте посилання.', 404);
      }
      console.error(`[Packs] Failed to load pack ${name}:`, err);
      throw new PackError('Telegram не відповів. Спробуйте ще раз.', 502);
    }
  }
}
