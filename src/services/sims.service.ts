import { env } from '../config/env.js';
import type { SimsState } from '../types/index.js';

export interface SimsPlumbob {
  on: boolean; // The user has the plumbob switched on in the Sims bot
  mood: string | null; // Emoji for the mood right now, null if the user does not show the mood
  picks: string[]; // Emojis of the colours picked by hand
}

const TIMEOUT_MS = 4000;
const EMOJI_ID = /^\d{1,32}$/;

/** Asks the Sims Life Helper bot which plumbob to show. Asking also tells it to leave the status to us */
export class SimsService {
  constructor(private url = env.SIMS_URL, private key = env.SIMS_LINK_KEY) {}

  public get configured(): boolean {
    return Boolean(this.url && this.key);
  }

  /** Null when the bot does not answer */
  public async getPlumbob(userId: number): Promise<SimsPlumbob | null> {
    if (!this.configured) return null;
    try {
      const response = await fetch(`${this.url.replace(/\/+$/, '')}/link/plumbob/${userId}`, {
        headers: { 'X-Link-Key': this.key },
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as Partial<SimsPlumbob>;
      const valid = (id: unknown): id is string => typeof id === 'string' && EMOJI_ID.test(id);
      return {
        on: data.on === true,
        mood: valid(data.mood) ? data.mood : null,
        picks: Array.isArray(data.picks) ? data.picks.filter(valid) : [],
      };
    } catch (err) {
      console.warn('[Sims] No answer:', err instanceof Error ? err.message : err);
      return null;
    }
  }

  public async getState(userId: number): Promise<SimsState> {
    if (!this.configured) return 'none';
    const plumbob = await this.getPlumbob(userId);
    if (!plumbob) return 'unreachable';
    return plumbob.on ? 'ready' : 'off';
  }
}
