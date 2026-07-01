import Rabbit from 'rabbit-node';

/**
 * Heuristically detects if the text is encoded in legacy Zawgyi.
 */
export function isZawgyi(text: string): boolean {
  if (!text) return false;

  // 1. Check for Karen/Shan code point ranges visually hijacked by Zawgyi
  const zawgyiSpecific = /[\u1033\u1060-\u106b\u1070-\u108f\u1090-\u1097]/;
  if (zawgyiSpecific.test(text)) return true;

  // 2. Check for vowel 'ေ' at the start of a word/syllable (e.g. start of string or preceded by whitespace)
  const zawgyiVowel = /(^|\s)ေ[က-အ]/;
  if (zawgyiVowel.test(text)) return true;

  // 3. Check for medial 'ျ' not preceded by a consonant (violates Unicode grammar)
  const zawgyiMedial = /(^|[^က-အ])ျ/;
  if (zawgyiMedial.test(text)) return true;

  return false;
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
