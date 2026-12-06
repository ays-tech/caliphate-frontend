// Helpers for text that may be Arabic, English, or both
// (e.g. "Sheikh Usman Bin Fodio الشيخ عثمان بن فودي").

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const LATIN = /[A-Za-z]/;

export const hasArabic = (s?: string | null) => !!s && ARABIC.test(s);
export const hasLatin = (s?: string | null) => !!s && LATIN.test(s);

/**
 * Splits a mixed name into its Latin part and its Arabic part.
 * "Sheikh Usman Bin Fodio الشيخ عثمان بن فودي" → { latin: "Sheikh Usman Bin Fodio", arabic: "الشيخ عثمان بن فودي" }
 * Pure Arabic → { latin: "", arabic: s }; pure Latin → { latin: s, arabic: "" }.
 */
export function splitBilingual(s?: string | null): { latin: string; arabic: string } {
  const text = (s || '').trim();
  if (!hasArabic(text)) return { latin: text, arabic: '' };
  if (!hasLatin(text)) return { latin: '', arabic: text };
  const i = text.search(ARABIC);
  const latin = text.slice(0, i).trim();
  const arabic = text.slice(i).trim();
  // Only split when the Arabic is a trailing block (no Latin after it)
  if (latin && !hasLatin(arabic)) return { latin, arabic };
  return { latin: text, arabic: '' };
}

/** The best short name for headings like "Works by …" */
export const displayName = (s?: string | null) => {
  const { latin, arabic } = splitBilingual(s);
  return latin || arabic;
};
