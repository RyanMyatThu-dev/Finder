import Rabbit from 'rabbit-node';

/**
 * Heuristically detects if the text is encoded in legacy Zawgyi.
 */
export function isZawgyi(text: string): boolean {
  if (!text) return false;
  // Heuristic checking for Zawgyi specific visual markers
  const zawgyiRegex = /[\u103b\u103e\u106a\u106b\u108f\u1090\u109b\u109c\u1033]|ေ[က-အ]|ျ[က-အ]/;
  return zawgyiRegex.test(text);
}

/**
 * Converts legacy Zawgyi to Unicode Form C. If already Unicode, normalizes it to Form C.
 */
export function zawgyiToUnicode(text: string): string {
  if (!text) return '';
  if (isZawgyi(text)) {
    return Rabbit.zg2uni(text).normalize('NFC');
  }
  return text.normalize('NFC');
}

/**
 * Converts Myanmar digit characters (၀-၉) to standard Arabic numerals (0-9).
 */
export function normalizeMyanmarDigits(text: string): string {
  if (!text) return '';
  return text.replace(/[၀-၉]/g, (match) => {
    return String(match.charCodeAt(0) - 4160); // 4160 is '၀' in Unicode
  });
}

/**
 * Fully cleanses, normalizes, and trims search input queries.
 */
export function cleanInput(text: string): string {
  if (!text) return '';
  let cleaned = zawgyiToUnicode(text);
  cleaned = normalizeMyanmarDigits(cleaned);
  return cleaned.trim();
}
