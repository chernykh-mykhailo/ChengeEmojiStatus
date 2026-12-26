import React from 'react';

/** @username that opens inside Telegram, or as a plain link in a browser */
export const TelegramLink: React.FC<{ username: string }> = ({ username }) => {
  const url = `https://t.me/${username}`;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        const tg = window.Telegram?.WebApp;
        if (!tg?.openTelegramLink) return;
        e.preventDefault();
        tg.openTelegramLink(url);
      }}
      className="inline-block py-1 text-xs font-medium text-blue-600 dark:text-blue-400"
    >
      @{username}
    </a>
  );
};
