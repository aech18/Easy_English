export type UnitId = string;
export type UnitFilter = 'all' | UnitId;
export type AppTab = 'taller' | 'practica' | 'flashcards';

export type EdSound = '/id/' | '/t/' | '/d/';

export interface VerbEntry {
  id: string;
  unitId: UnitId;
  type: 'irregular' | 'regular';
  base: string;
  past: string;
  participle: string;
  spanish: string;
  edSound?: EdSound;
  note?: string;
  /** Excluir del quiz de sonido -ed (p. ej. cuando la tabla de clase difiere del estándar). */
  excludeFromEdQuiz?: boolean;
}

export type PronounColumnKey =
  | 'subject'
  | 'object'
  | 'possessiveAdj'
  | 'possessivePron'
  | 'reflexive';

export interface PronounColumnMeta {
  key: PronounColumnKey;
  label: string;
  shortLabel: string;
  positionRule: string;
}

export interface PronounCellExample {
  form: string;
  sentence: string;
  translation: string;
  audioText?: string;
}

export interface PronounMatrixData {
  columns: PronounColumnMeta[];
  rows: PronounRow[];
  /** Regla breve mostrada sobre la matriz (texto plano). */
  ruleNote?: { label: string; withNoun: string; withoutNoun: string };
  /** Explicación cuando una celda no aplica (p. ej. "It" sin pronombre posesivo). */
  emptyCellNote?: string;
}

export interface PronounRow {
  id: string;
  label: string;
  spanishLabel: string;
  subject: PronounCellExample;
  object: PronounCellExample;
  possessiveAdj: PronounCellExample;
  possessivePron: PronounCellExample | null;
  reflexive: PronounCellExample;
}

export interface GrammarTable {
  headers: string[];
  rows: string[][];
}

export interface GrammarExample {
  en: string;
  es?: string;
  highlight?: string;
}

export interface GrammarSectionBlock {
  heading: string;
  body?: string;
  bullets?: string[];
  table?: GrammarTable;
  examples?: GrammarExample[];
  callout?: string;
}

export interface GrammarCardData {
  id: string;
  unitId: UnitId;
  number: string;
  title: string;
  summary: string;
  blocks: GrammarSectionBlock[];
  /** Ficha desplegada al abrir la app por primera vez. */
  defaultOpen?: boolean;
}

export interface AlphabetEntry {
  letter: string;
  pronunciation: string;
}

export interface SymbolEntry {
  symbol: string;
  en: string;
  es: string;
}

export interface VocabItem {
  en: string;
  es: string;
  note?: string;
  category: VocabCategory;
  /** Contable [C] o incontable [U] (sustantivos de comida, etc.). */
  countability?: 'C' | 'U';
}

/** Categorías conocidas (autocompletado) + cualquier categoría nueva de futuras unidades. */
export type VocabCategory =
  | 'Familia'
  | 'Escuela'
  | 'Transporte'
  | 'Rutinas y Comida'
  | 'Adjetivos'
  | 'Adverbios'
  | 'Demostrativos'
  | 'Cuantificadores'
  | 'La Hora'
  | (string & {});

export interface ReadingPassage {
  id: string;
  unitId: UnitId;
  title: string;
  paragraphs: string[];
  keyFacts: string[];
}

export interface GappedReadingData {
  id: string;
  unitId: UnitId;
  title: string;
  paragraphs: Array<{
    segments: Array<string | { gapNumber: number }>;
  }>;
  options: Array<{
    letter: string;
    text: string;
  }>;
  answers: Record<number, { letter: string; cue: string }>;
  distractors: string[];
}

export interface PenfriendModel {
  subject: string;
  salutation: string;
  paragraphs: string[];
}

// Practice Question Types
export type QuestionKind = 'error-hunter' | 'word-order' | 'fill-blank' | 'ed-sound' | 'classify';

export interface BaseQuestion {
  id: string;
  unitId: UnitId;
  kind: QuestionKind;
  prompt: string;
  explanation: string;
  audioText?: string;
  audioSlug?: string;
}

export interface ErrorHunterQuestion extends BaseQuestion {
  kind: 'error-hunter';
  tokens: string[];
  errorIndex: number;
  errorWord: string;
  correctionOptions: string[];
  correctCorrection: string;
  correctedSentence: string;
}

export interface WordOrderQuestion extends BaseQuestion {
  kind: 'word-order';
  tagLabel: string;
  scrambledTokens: string[];
  correctSentence: string;
  targetTokens: string[];
  /** Otras oraciones igualmente correctas (p. ej. otro orden válido del adverbio). */
  acceptedSentences?: string[];
}

export interface FillBlankQuestion extends BaseQuestion {
  kind: 'fill-blank';
  categoryLabel: string;
  sentenceBefore: string;
  sentenceAfter: string;
  options: string[];
  correctOption: string;
  fullSentence: string;
}

export interface EdSoundQuestion extends BaseQuestion {
  kind: 'ed-sound';
  base: string;
  past: string;
  spanish: string;
  correctSound: EdSound;
  note?: string;
}

/** Clasificación genérica (p. ej. HOW MANY? vs. HOW MUCH?), definida 100% en datos. */
export interface ClassifyQuestion extends BaseQuestion {
  kind: 'classify';
  categoryLabel: string;
  /** Palabra o expresión a clasificar (se muestra grande y se puede escuchar). */
  item: string;
  itemTranslation?: string;
  options: Array<{ id: string; label: string; hint?: string }>;
  correctOptionId: string;
}

export type PracticeQuestion =
  | ErrorHunterQuestion
  | WordOrderQuestion
  | FillBlankQuestion
  | EdSoundQuestion
  | ClassifyQuestion;

// Flashcards
export type FlashcardStatus = 'new' | 'review' | 'mastered';

export interface FlashcardItem {
  id: string;
  deckId: string;
  unitId: UnitId;
  frontTitle: string;
  frontSubtitle?: string;
  frontMeta?: string;
  backTitle: string;
  backDetail?: string;
  exampleEn?: string;
  audioFront: string;
  audioFrontSlug?: string;
  audioFrontFallback?: string;
  audioBack?: string;
  audioSlug?: string;
  audioBackFallback?: string;
}

export interface FlashcardDeck {
  id: string;
  unitId: UnitId;
  title: string;
  description: string;
  cards: FlashcardItem[];
}

export interface UnitDefinition {
  id: UnitId;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  cheatSheet: GrammarCardData[];
  vocabulary?: VocabItem[];
  alphabet?: AlphabetEntry[];
  symbols?: SymbolEntry[];
  pronounMatrix?: PronounMatrixData;
  verbs?: VerbEntry[];
  readings?: ReadingPassage[];
  gappedReading?: GappedReadingData;
  penfriendModel?: PenfriendModel;
  exercises: PracticeQuestion[];
  customFlashcards?: FlashcardDeck[];
  /**
   * `false` evita el mazo genérico de vocabulario cuando la unidad define
   * su propio mazo temático en `customFlashcards` (p. ej. Comida y Bebidas).
   */
  generateVocabularyDeck?: boolean;
}

// Local Persistence
export interface ChallengeRecord {
  date: string; // YYYY-MM-DD
  score: number;
  total: number;
  scope: UnitFilter;
  completedAt: string;
}

export interface PersistedStudyState {
  schemaVersion?: number;
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  completedDates: string[];
  history: ChallengeRecord[];
  flashcardStatus: Record<string, FlashcardStatus>;
  gappedReadingAnswers: Record<number, string>;
}
