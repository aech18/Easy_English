import {
  EdSoundQuestion,
  FlashcardDeck,
  FlashcardItem,
  GrammarCardData,
  PracticeQuestion,
  PronounColumnMeta,
  PronounRow,
  UnitDefinition,
  UnitFilter,
  UnitId,
  VerbEntry,
  VocabItem,
} from '../types';
import { UNIT_01 } from './unit-01-basics';
import { UNIT_02 } from './unit-02-pronouns-past';
import { cleanSpeechForm, ED_SOUND_RULES } from './unit-02-verbs';

/**
 * Índice modular de unidades del curso (Arquitectura `course-content`).
 * Para añadir una nueva unidad (ej. unit-03), créala en `src/data/units/`
 * y agrégala a este arreglo sin tocar la UI.
 */
export const UNITS: UnitDefinition[] = [UNIT_01, UNIT_02];

export { ED_SOUND_RULES, cleanSpeechForm };

export function getUnitById(id: UnitId): UnitDefinition | undefined {
  return UNITS.find((u) => u.id === id);
}

export function getUnitsForFilter(filter: UnitFilter = 'all'): UnitDefinition[] {
  if (filter === 'all') return UNITS;
  return UNITS.filter((u) => u.id === filter);
}

export function getVerbsForFilter(filter: UnitFilter = 'all'): VerbEntry[] {
  return getUnitsForFilter(filter).flatMap((u) => u.verbs ?? []);
}

export function getVocabularyForFilter(filter: UnitFilter = 'all'): VocabItem[] {
  return getUnitsForFilter(filter).flatMap((u) => u.vocabulary ?? []);
}

export function getPronounMatricesForFilter(filter: UnitFilter = 'all'): Array<{
  unitId: UnitId;
  columns: PronounColumnMeta[];
  rows: PronounRow[];
}> {
  return getUnitsForFilter(filter)
    .filter((u) => Boolean(u.pronounMatrix))
    .map((u) => ({
      unitId: u.id,
      columns: u.pronounMatrix!.columns,
      rows: u.pronounMatrix!.rows,
    }));
}

export function getGrammarCardsForFilter(filter: UnitFilter = 'all'): GrammarCardData[] {
  return getUnitsForFilter(filter).flatMap((u) => u.cheatSheet);
}

function buildIrregularVerbCards(unit: UnitDefinition, verbs: VerbEntry[]): FlashcardItem[] {
  return verbs.map((v) => {
    const isRead = v.base.trim().toLowerCase() === 'read';
    return {
      id: `fc-${unit.id}-${v.id}`,
      deckId: `deck-${unit.id}-irregular`,
      unitId: unit.id,
      frontTitle: v.base,
      frontSubtitle: 'Verbo Irregular · Infinitivo',
      frontMeta: v.spanish,
      backTitle: `${v.past}  ·  ${v.participle}`,
      backDetail: `Past Simple: ${v.past} · Past Participle: ${v.participle}`,
      exampleEn: `${cleanSpeechForm(v.base)} -> ${cleanSpeechForm(v.past)} -> ${cleanSpeechForm(v.participle)}`,
      audioFront: cleanSpeechForm(v.base),
      audioFrontSlug: isRead ? 'read' : undefined,
      audioFrontFallback: isRead ? 'read' : undefined,
      audioBack: isRead
        ? 'Read, Read, Read'
        : `${cleanSpeechForm(v.base)}, ${cleanSpeechForm(v.past)}, ${cleanSpeechForm(v.participle)}`,
      audioSlug: isRead ? 'read-read-read' : undefined,
      audioBackFallback: isRead ? 'read, red, red' : undefined,
    };
  });
}

function buildRegularVerbCards(unit: UnitDefinition, verbs: VerbEntry[]): FlashcardItem[] {
  return verbs.map((v) => ({
    id: `fc-${unit.id}-${v.id}`,
    deckId: `deck-${unit.id}-regular`,
    unitId: unit.id,
    frontTitle: `${v.base} -> ${v.past}`,
    frontSubtitle: 'Verbo Regular · ¿Qué sonido -ed tiene?',
    frontMeta: v.spanish,
    backTitle: `Sonido ${v.edSound ?? ''}`.trim(),
    backDetail: v.note ? `${v.spanish} · ${v.note}` : `Past Simple y Participle: ${v.past}`,
    audioFront: cleanSpeechForm(v.base),
    audioBack: cleanSpeechForm(v.past),
  }));
}

export function getAllFlashcardDecks(filter: UnitFilter = 'all'): FlashcardDeck[] {
  const units = getUnitsForFilter(filter);
  const decks: FlashcardDeck[] = [];

  for (const unit of units) {
    if (unit.verbs && unit.verbs.length > 0) {
      const irregular = unit.verbs.filter((v) => v.type === 'irregular');
      const regular = unit.verbs.filter((v) => v.type === 'regular');

      if (irregular.length > 0) {
        decks.push({
          id: `deck-${unit.id}-irregular`,
          unitId: unit.id,
          title: `Verbos Irregulares (${irregular.length})`,
          description: `${unit.code}: Infinitivo -> Past Simple y Participio.`,
          cards: buildIrregularVerbCards(unit, irregular),
        });
      }

      if (regular.length > 0) {
        decks.push({
          id: `deck-${unit.id}-regular`,
          unitId: unit.id,
          title: `Verbos Regulares y Sonido -ed (${regular.length})`,
          description: 'Identifica si la terminación -ed suena /id/, /t/ o /d/ con audio.',
          cards: buildRegularVerbCards(unit, regular),
        });
      }
    }

    if (unit.pronounMatrix && unit.pronounMatrix.rows.length > 0) {
      decks.push({
        id: `deck-${unit.id}-pronouns`,
        unitId: unit.id,
        title: `Matriz de Pronombres (${unit.pronounMatrix.rows.length} personas)`,
        description: 'Sujeto, Objeto, Adjetivo Posesivo, Pronombre Posesivo y Reflexivo.',
        cards: unit.pronounMatrix.rows.map((row) => ({
          id: `fc-${unit.id}-pron-${row.id}`,
          deckId: `deck-${unit.id}-pronouns`,
          unitId: unit.id,
          frontTitle: `${row.label} (${row.spanishLabel})`,
          frontSubtitle: 'Sujeto · Objeto · Adj. Pos. · Pron. Pos. · Reflexivo',
          backTitle: `${row.subject.form} · ${row.object.form} · ${row.possessiveAdj.form} · ${row.possessivePron ? row.possessivePron.form : '—'} · ${row.reflexive.form}`,
          backDetail: `${row.possessiveAdj.sentence} / ${row.reflexive.sentence}`,
          exampleEn: row.possessivePron ? row.possessivePron.sentence : row.reflexive.sentence,
          audioFront: `${row.subject.form}, ${row.object.form}, ${row.possessiveAdj.form}${row.possessivePron ? ', ' + row.possessivePron.form : ''}, ${row.reflexive.form}`,
          audioBack: row.reflexive.sentence,
        })),
      });
    }

    if (unit.vocabulary && unit.vocabulary.length > 0) {
      const vocabCategories = Array.from(new Set(unit.vocabulary.map((v) => v.category)));
      decks.push({
        id: `deck-${unit.id}-vocab`,
        unitId: unit.id,
        title: `Vocabulario Clave (${unit.vocabulary.length})`,
        description: `${unit.code}: ${vocabCategories.join(', ')}.`,
        cards: unit.vocabulary.map((item, idx) => ({
          id: `fc-${unit.id}-vocab-${idx + 1}`,
          deckId: `deck-${unit.id}-vocab`,
          unitId: unit.id,
          frontTitle: item.en,
          frontSubtitle: item.category,
          backTitle: item.es,
          backDetail: item.note,
          audioFront: cleanSpeechForm(item.en),
        })),
      });
    }

    if (unit.customFlashcards && unit.customFlashcards.length > 0) {
      decks.push(...unit.customFlashcards);
    }
  }

  return decks;
}

export function buildEdSoundPool(filter: UnitFilter = 'all'): EdSoundQuestion[] {
  const verbs = getVerbsForFilter(filter);
  // Excluimos 'Use' del quiz para evitar ambigüedad con la nota de pronunciación estándar /d/
  return verbs
    .filter((v) => v.type === 'regular' && v.base !== 'Use' && v.edSound)
    .map((verb) => ({
      id: `ed-${verb.id}`,
      unitId: verb.unitId,
      kind: 'ed-sound',
      prompt: 'Escucha el verbo regular en pasado y clasifica la terminación -ed:',
      base: verb.base,
      past: verb.past,
      spanish: verb.spanish,
      correctSound: verb.edSound!,
      note: verb.note,
      explanation:
        verb.edSound === '/id/'
          ? `"${verb.base}" termina en sonido t o d, por lo que "${verb.past}" añade sílaba extra: /id/.`
          : verb.edSound === '/t/'
            ? `"${verb.base}" termina en consonante sorda (k, p, s, sh, ch, f), por lo que "${verb.past}" suena /t/.`
            : `"${verb.base}" termina en vocal o consonante sonora, por lo que "${verb.past}" suena /d/.`,
      audioText: verb.past,
    }));
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getTodaySeed(): number {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function hashScope(scope: string): number {
  let h = 17;
  for (let i = 0; i < scope.length; i++) {
    h = (h * 31 + scope.charCodeAt(i)) % 997;
  }
  return h;
}

export function buildDailyChallenge(scope: UnitFilter, roundOffset = 0): PracticeQuestion[] {
  const seed = getTodaySeed() + roundOffset * 97 + hashScope(scope);
  const units = getUnitsForFilter(scope);
  const allExercises = units.flatMap((u) => u.exercises);

  const ehPool = seededShuffle(
    allExercises.filter((q) => q.kind === 'error-hunter'),
    seed + 1
  );
  const woPool = seededShuffle(
    allExercises.filter((q) => q.kind === 'word-order'),
    seed + 2
  );
  const fbPool = seededShuffle(
    allExercises.filter((q) => q.kind === 'fill-blank'),
    seed + 3
  );
  const edPool = seededShuffle(buildEdSoundPool(scope), seed + 4);

  const selected: PracticeQuestion[] = [];
  const usedIds = new Set<string>();

  const take = (pool: PracticeQuestion[], count: number) => {
    for (const q of pool) {
      if (selected.length >= 10 || count <= 0) break;
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        selected.push(q);
        count--;
      }
    }
  };

  if (edPool.length > 0) {
    take(ehPool, 3);
    take(woPool, 2);
    take(fbPool, 3);
    take(edPool, 2);
  } else {
    take(ehPool, 3);
    take(woPool, 3);
    take(fbPool, 4);
  }

  // Rellena hasta 10 si alguna categoría tuvo menos elementos
  const remaining = seededShuffle([...ehPool, ...woPool, ...fbPool, ...edPool], seed + 7);
  take(remaining, 10 - selected.length);

  return seededShuffle(selected, seed + 9).slice(0, 10);
}
