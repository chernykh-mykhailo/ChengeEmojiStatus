import type { UserProfileResponse, EmojiItem, User, RotationMode, ScheduleFrequency, PackSummary, PackDetails, SimsState } from './types';
import { t } from './texts';

function getInitData(): string {
  if (typeof window !== 'undefined' && window.Telegram?.WebApp?.initData) {
    return window.Telegram.WebApp.initData;
  }
  return '';
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const initData = getInitData();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (initData) {
    headers.set('x-telegram-init-data', initData);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  // No signature from Telegram, or an old one
  if (response.status === 401 || response.status === 403) throw new Error(t.openInTelegram);

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const api = {
  getProfile: (): Promise<UserProfileResponse> => {
    return request<UserProfileResponse>('/api/users/me');
  },

  updateAccess: (granted: boolean): Promise<{ success: boolean; accessGranted: boolean }> => {
    return request('/api/users/access', {
      method: 'POST',
      body: JSON.stringify({ granted }),
    });
  },

  updateSettings: (settings: {
    isRotationEnabled?: boolean;
    rotationMode?: RotationMode;
    frequency?: ScheduleFrequency;
    intervalHours?: number;
    targetDays?: number[];
    rotateHour?: number;
    simsLinked?: boolean;
  }): Promise<{ success: boolean; user: User }> => {
    return request('/api/users/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  },

  getSims: (): Promise<{ state: SimsState; bot?: string | null }> => {
    return request('/api/users/sims');
  },

  addEmoji: (customEmojiId: string, label?: string): Promise<{ success: boolean; item: EmojiItem }> => {
    return request('/api/emojis', {
      method: 'POST',
      body: JSON.stringify({ customEmojiId, label }),
    });
  },

  addEmojis: (items: { customEmojiId: string; label?: string }[]): Promise<{ success: boolean; items: EmojiItem[] }> => {
    return request('/api/emojis/bulk', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  getPacks: (): Promise<{ packs: PackSummary[] }> => {
    return request('/api/packs');
  },

  getPack: (name: string): Promise<PackDetails> => {
    return request(`/api/packs/${encodeURIComponent(name)}`);
  },

  deleteEmoji: (id: number): Promise<{ success: boolean }> => {
    return request(`/api/emojis/${id}`, {
      method: 'DELETE',
    });
  },

  reorderEmojis: (emojiIds: number[]): Promise<{ success: boolean }> => {
    return request('/api/emojis/reorder', {
      method: 'POST',
      body: JSON.stringify({ emojiIds }),
    });
  },

  triggerRotation: (): Promise<{ success: boolean; customEmojiId: string }> => {
    return request('/api/emojis/rotate', {
      method: 'POST',
    });
  },
};
