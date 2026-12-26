import { env } from '../config/env.js';
import type { SimsState } from '../types/index.js';

export interface SimsPlumbob {
  bot: string | null; // Username of the Sims bot
  on: boolean; // The user has the plumbob switched on in the Sims bot
  mood: string | null; // Emoji for the mood right now, null if the user does not show the mood
  picks: string[]; // Emojis of the colours picked by hand
}

const TIMEOUT_MS = 4000;
const USERNAME = /^\w{4,32}$/;
const EMOJI_ID = /^\d{1,32}$/;

/** Asks the Sims Life Helper bot which plumbob to show. Asking also tells it to leave the status to us */
export class SimsService {
  private bot: string | null = null;
  /** Our own username, for the Sims bot to link to */
  public self: string | null = null;

  constructor(private url = env.SIMS_URL, private key = env.SIMS_LINK_KEY) {}

  public get configured(): boolean {
    return Boolean(this.url && this.key);
  }

  /** Null when the bot does not answer */
  public async getPlumbob(userId: number): Promise<SimsPlumbob | null> {
    if (!this.configured) return null;
    try {
      const response = await fetch(`${this.url.replace(/\/+$/, '')}/link/plumbob/${userId}`, {
        headers: { 'X-Link-Key': this.key, ...(this.self ? { 'X-Link-Bot': this.self } : {}) },
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as Partial<SimsPlumbob>;
      const valid = (id: unknown): id is string => typeof id === 'string' && EMOJI_ID.test(id);
      if (typeof data.bot === 'string' && USERNAME.test(data.bot)) this.bot = data.bot;
      return {
        bot: this.bot,
        on: data.on === true,
        mood: valid(data.mood) ? data.mood : null,
        picks: Array.isArray(data.picks) ? data.picks.filter(valid) : [],
      };
    } catch (err) {
      console.warn('[Sims] No answer:', err instanceof Error ? err.message : err);
      return null;
    }
  }

  /** Asked about nobody, so that no one's status is taken over */
  public async getBot(): Promise<string | null> {
    if (!this.bot) await this.getPlumbob(0);
    return this.bot;
  }

  public async getState(userId: number): Promise<SimsState> {
    if (!this.configured) return 'none';
    const plumbob = await this.getPlumbob(userId);
    if (!plumbob) return 'unreachable';
    return plumbob.on ? 'ready' : 'off';
  }
}
