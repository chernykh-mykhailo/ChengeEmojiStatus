/** Pack name from a t.me/addemoji or tg://addemoji link, or from the bare name; null if it is neither */
export function parsePackName(input: string): string | null {
  const text = input.trim();
  const linked = text.match(/(?:t\.me\/(?:addemoji|addstickers)\/|[?&]set=)([A-Za-z0-9_]+)/i);
  if (linked) return linked[1];
  return /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(text) ? text : null;
}
