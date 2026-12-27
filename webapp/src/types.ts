export type RotationMode = 'sequential' | 'random';
export type ScheduleFrequency = 'daily' | 'interval' | 'custom_days' | 'weekly';

export interface User {
  telegramId: number;
  username: string | null;
  firstName: string;
  language: 'uk' | 'en' | null; // Picked with /language, null = as in Telegram
  isRotationEnabled: boolean;
  rotationMode: RotationMode;
  frequency: ScheduleFrequency;
  intervalHours: number;
  targetDays: number[];
  currentEmojiIndex: number;
  accessGranted: boolean;
  simsLinked: boolean;
  rotateHour: number;
  lastRotatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 'none' = no link on this server, 'idle' = switched off, 'off' = no plumbob switched on in the Sims bot */
export type SimsState = 'none' | 'idle' | 'ready' | 'off' | 'unreachable';

export interface EmojiItem {
  id: number;
  userId: number;
  customEmojiId: string;
  label: string | null;
  orderIndex: number;
  createdAt: string;
}

export interface PackSummary {
  name: string;
  title: string;
}

export interface PackEmoji {
  customEmojiId: string;
  emoji: string;
  needsRepainting: boolean;
}

export interface PackDetails extends PackSummary {
  emojis: PackEmoji[];
}

export interface RotationLog {
  id: number;
  userId: number;
  customEmojiId: string;
  status: 'success' | 'failed';
  errorMessage: string | null;
  createdAt: string;
}

export interface UserProfileResponse {
  user: User;
  emojis: EmojiItem[];
  recentLogs: RotationLog[];
}
