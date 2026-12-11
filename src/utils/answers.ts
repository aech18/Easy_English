/**
 * Normalización de respuestas para la Práctica.
 * Acepta como equivalentes: mayúsculas/minúsculas, espacios extra, apóstrofos
 * tipográficos (’ ‘ ´ `), puntuación final y contracciones (didn't = did not).
 */

const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\bain't\b/g, 'am not'],
  [/\b(\w+)n't\b/g, '$1 not'],
  [/\bi'm\b/g, 'i am'],
  [/\b(you|we|they|who|what)'re\b/g, '$1 are'],
  [/\b(i|you|we|they|who|what)'ve\b/g, '$1 have'],
  [/\b(i|you|he|she|it|we|they|that|there|who|what)'ll\b/g, '$1 will'],
  // 's solo se expande en pronombres/interrogativos donde es inequívoco (is);
  // en sustantivos es posesivo ("Mary's book") y se deja intacto.
  [/\b(he|she|it|that|there|what|where|who|how|here)'s\b/g, '$1 is'],
  [/\blet's\b/g, 'let us'],
];

export function normalizeAnswer(raw: string): string {
  let s = raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’´`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of CONTRACTIONS) {
    s = s.replace(pattern, replacement);
  }

  return s
    .replace(/\s+([?.!,;:])/g, '$1')
    .replace(/[.!]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function answersMatch(given: string, expected: string | string[]): boolean {
  const target = normalizeAnswer(given);
  const list = Array.isArray(expected) ? expected : [expected];
  return list.some((candidate) => normalizeAnswer(candidate) === target);
}
