import React, { useEffect, useState, useCallback } from 'react';
import { X, Check, Loader2 } from 'lucide-react';
import type { EmojiItem, PackDetails, PackEmoji, PackSummary } from '../types';
import { api } from '../api';
import { TelegramLink } from './TelegramLink';
import { parsePackName } from '../packLink';

interface PackPickerProps {
  initialPack?: string;
  emojis: EmojiItem[];
  onAdded: (items: EmojiItem[]) => void;
  onClose: () => void;
}

/** Makes emoji packs; its "pack is ready" message links back here */
const PACK_MAKER = 'EmojiStickerCopyBot';

const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Щось пішло не так');

export const PackPicker: React.FC<PackPickerProps> = ({ initialPack, emojis, onAdded, onClose }) => {
  const [link, setLink] = useState('');
  const [packs, setPacks] = useState<PackSummary[]>([]);
  const [pack, setPack] = useState<PackDetails | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const added = new Set(emojis.map((e) => e.customEmojiId));
  const available = pack?.emojis.filter((e) => !added.has(e.customEmojiId)) ?? [];

  const openPack = useCallback(async (name: string) => {
    setLoading(true);
    setError(null);
    setSelected(new Set());
    try {
      const opened = await api.getPack(name);
      setPack(opened);
      setPacks((list) => (list.some((p) => p.name === opened.name)
        ? list
        : [{ name: opened.name, title: opened.title }, ...list]));
    } catch (err) {
      setPack(null);
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api.getPacks()
      .then((res) => setPacks((opened) => [
        ...res.packs,
        ...opened.filter((p) => !res.packs.some((r) => r.name === p.name)),
      ]))
      .catch((err) => console.error('Failed to load packs:', err));
    if (initialPack) openPack(initialPack);
  }, [initialPack, openPack]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = parsePackName(link);
    if (!name) {
      setError('Вставте посилання виду t.me/addemoji/назва');
      return;
    }
    openPack(name);
  };

  const toggle = (id: string) => {
    window.Telegram?.WebApp.HapticFeedback?.impactOccurred('light');
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const allSelected = available.length > 0 && selected.size === available.length;
  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(available.map((e) => e.customEmojiId)));
  };

  const handleAdd = async () => {
    if (!pack) return;
    setSaving(true);
    setError(null);
    try {
      // keep the order of the pack
      const chosen = pack.emojis.filter((e) => selected.has(e.customEmojiId));
      const res = await api.addEmojis(
        chosen.map((e) => ({ customEmojiId: e.customEmojiId, label: pack.title }))
      );
      onAdded(res.items);
      window.Telegram?.WebApp.HapticFeedback?.notificationOccurred('success');
      onClose();
    } catch (err) {
      setError(errorText(err));
      window.Telegram?.WebApp.HapticFeedback?.notificationOccurred('error');
    } finally {
      setSaving(false);
    }
  };

  const tile = (item: PackEmoji) => {
    const isAdded = added.has(item.customEmojiId);
    const isSelected = selected.has(item.customEmojiId);
    return (
      <button
        key={item.customEmojiId}
        type="button"
        disabled={isAdded}
        onClick={() => toggle(item.customEmojiId)}
        aria-pressed={isSelected}
        aria-label={item.emoji}
        className={`relative aspect-square rounded-xl border-2 flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 ${
          isSelected ? 'border-blue-500' : 'border-transparent'
        } ${isAdded ? 'opacity-40' : 'cursor-pointer active:scale-95'}`}
      >
        <span className="absolute text-2xl">{item.emoji}</span>
        <img
          src={`/api/emojis/image/${item.customEmojiId}`}
          alt=""
          loading="lazy"
          // monochrome emojis are white: paint them to match the theme
          className={`relative w-3/4 h-3/4 object-contain ${item.needsRepainting ? 'brightness-0 dark:invert' : ''}`}
          onLoad={(e) => {
            const placeholder = e.currentTarget.previousElementSibling as HTMLElement;
            placeholder.style.visibility = 'hidden';
          }}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        {(isSelected || isAdded) && (
          <span className={`absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white ${isAdded ? 'bg-zinc-500' : 'bg-blue-600'}`}>
            <Check className="w-3 h-3" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 !mt-0 z-50 flex flex-col bg-white dark:bg-zinc-950">
      <div className="w-full max-w-md mx-auto flex flex-col flex-1 min-h-0">
        <div className="p-4 pb-3 space-y-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Емодзі-паки</h2>
            <button type="button" onClick={onClose} aria-label="Закрити" className="p-1 text-zinc-500 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex space-x-2">
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="t.me/addemoji/..."
              className="flex-1 min-w-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={loading || !link.trim()}
              className="bg-blue-600 text-white text-xs font-semibold px-3 rounded-xl disabled:opacity-50 cursor-pointer"
            >
              Відкрити
            </button>
          </form>

          {packs.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {packs.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => openPack(p.name)}
                  className={`flex-shrink-0 max-w-[12rem] truncate text-xs px-3 py-1.5 rounded-full cursor-pointer ${
                    pack?.name === p.name
                      ? 'bg-blue-600 text-white'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {error && <p className="text-xs text-rose-500 mb-3">{error}</p>}
          {loading ? (
            <Loader2 className="w-6 h-6 text-blue-500 animate-spin mx-auto mt-8" />
          ) : pack ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate">
                  {pack.title} · {pack.emojis.length}
                </p>
                {available.length > 0 && (
                  <button type="button" onClick={toggleAll} className="text-xs text-blue-600 dark:text-blue-400 flex-shrink-0 ml-2 cursor-pointer">
                    {allSelected ? 'Зняти всі' : 'Обрати всі'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-6 gap-2">{pack.emojis.map(tile)}</div>
            </>
          ) : (
            <div className="text-xs text-zinc-500 text-center mt-8 px-6 space-y-3">
              <p>
                {packs.length > 0
                  ? 'Оберіть пак вище або вставте посилання на новий.'
                  : 'Вставте посилання на емодзі-пак, і тут з’являться всі його емодзі.'}
              </p>
              <p>
                Хочете свій пак? Зробіть його в{' '}
                <TelegramLink username={PACK_MAKER} />
              </p>
            </div>
          )}
        </div>

        {pack && (
          <div className="p-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleAdd}
              disabled={saving || selected.size === 0}
              className="w-full bg-blue-600 text-white text-sm font-semibold py-3 rounded-xl disabled:opacity-40 cursor-pointer"
            >
              {selected.size > 0 ? `Додати в ротацію (${selected.size})` : 'Торкніться емодзі, щоб обрати'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
