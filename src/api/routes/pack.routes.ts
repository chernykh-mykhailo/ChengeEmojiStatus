import { Hono } from 'hono';
import type { UserService } from '../../services/user.service.js';
import { PackError, type PackService } from '../../services/pack.service.js';
import { textsFor } from '../../locales/index.js';
import type { AppEnv, WebAppUser } from '../../types/index.js';

export function createPackRoutes(userService: UserService, packService: PackService) {
  const router = new Hono<AppEnv>();

  router.get('/', async (c) => {
    const user = c.get('telegramUser') as WebAppUser;
    const emojiIds = userService.getUserEmojis(user.id).map((e) => e.customEmojiId);
    const packs = await packService.listPacks(user.id, emojiIds);
    return c.json({ packs });
  });

  router.get('/:name', async (c) => {
    const user = c.get('telegramUser') as WebAppUser;
    const t = textsFor(user.language_code).errors;
    const name = c.req.param('name');
    if (!/^[A-Za-z0-9_]{1,64}$/.test(name)) {
      return c.json({ error: t.packName }, 400);
    }

    try {
      return c.json(await packService.openPack(user.id, name));
    } catch (err) {
      if (err instanceof PackError) {
        return c.json({ error: t[err.reason] }, err.status);
      }
      throw err;
    }
  });

  return router;
}
