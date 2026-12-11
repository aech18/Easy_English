import { UNITS, getUnitById } from '../data/units';
import { ChallengeRecord, FlashcardStatus, PersistedStudyState, UnitFilter } from '../data/types';

const STORAGE_KEY = 'english_a1_state_v1';
const LEGACY_STORAGE_KEY = 'cuaderno_a1_study_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export const STUDY_STATE_SCHEMA_VERSION = 1;

export function getDefaultStudyState(): PersistedStudyState {
  return {
    schemaVersion: STUDY_STATE_SCHEMA_VERSION,
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    history: [],
    flashcardStatus: {},
    gappedReadingAnswers: {},
  };
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const FLASHCARD_STATUSES: ReadonlySet<string> = new Set<FlashcardStatus>(['new', 'review', 'mastered']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCount(value: unknown): number {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function toDateKey(value: unknown): string | null {
  return typeof value === 'string' && DATE_KEY_RE.test(value) ? value : null;
}

function sanitizeHistory(value: unknown): ChallengeRecord[] {
  if (!Array.isArray(value)) return [];
  const out: ChallengeRecord[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const date = toDateKey(item.date);
    if (!date) continue;
    out.push({
      date,
      score: toCount(item.score),
      total: toCount(item.total),
      scope: typeof item.scope === 'string' && item.scope ? item.scope : 'all',
      completedAt: typeof item.completedAt === 'string' ? item.completedAt : `${date}T00:00:00.000Z`,
    });
  }
  return out.slice(0, 30);
}

function sanitizeFlashcardStatus(value: unknown): Record<string, FlashcardStatus> {
  if (!isRecord(value)) return {};
  const out: Record<string, FlashcardStatus> = {};
  for (const [id, status] of Object.entries(value)) {
    if (typeof status === 'string' && FLASHCARD_STATUSES.has(status)) {
      out[id] = status as FlashcardStatus;
    }
  }
  return out;
}

function sanitizeGappedAnswers(value: unknown): Record<number, string> {
  if (!isRecord(value)) return {};
  const out: Record<number, string> = {};
  for (const [gap, letter] of Object.entries(value)) {
    const n = Number(gap);
    if (Number.isInteger(n) && typeof letter === 'string') {
      out[n] = letter;
    }
  }
  return out;
}

/**
 * Normaliza cualquier estado guardado (versiones previas, campos faltantes o
 * tipos inesperados) sin descartar los datos válidos del usuario.
 */
export function migrateStudyState(raw: unknown): PersistedStudyState {
  const base = getDefaultStudyState();
  if (!isRecord(raw)) return base;

  const completedDates = Array.isArray(raw.completedDates)
    ? Array.from(new Set(raw.completedDates.map(toDateKey).filter((d): d is string => d !== null)))
    : [];
  const currentStreak = toCount(raw.currentStreak);

  return {
    schemaVersion: STUDY_STATE_SCHEMA_VERSION,
    currentStreak,
    bestStreak: Math.max(toCount(raw.bestStreak), currentStreak),
    lastCompletedDate: toDateKey(raw.lastCompletedDate),
    completedDates,
    history: sanitizeHistory(raw.history),
    flashcardStatus: sanitizeFlashcardStatus(raw.flashcardStatus),
    gappedReadingAnswers: sanitizeGappedAnswers(raw.gappedReadingAnswers),
  };
}

function backupCorruptState(raw: string): void {
  try {
    window.localStorage.setItem(`${STORAGE_KEY}__backup_corrupt`, raw);
  } catch {
    // Sin espacio o almacenamiento bloqueado: no hay nada más que hacer.
  }
}

export function loadStudyState(): PersistedStudyState {
  if (typeof window === 'undefined') return getDefaultStudyState();

  let raw: string | null = null;
  try {
    raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
  } catch {
    return getDefaultStudyState();
  }
  if (!raw) return getDefaultStudyState();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // JSON corrupto: se respalda antes de que el siguiente guardado lo sobrescriba.
    backupCorruptState(raw);
    return getDefaultStudyState();
  }

  const merged = migrateStudyState(parsed);

  // La racha solo sigue viva si el último reto fue hoy o ayer.
  const today = getLocalDateKey();
  const yesterday = getYesterdayKey(today);
  if (merged.lastCompletedDate !== today && merged.lastCompletedDate !== yesterday) {
    merged.currentStreak = 0;
  }

  return merged;
}

export function saveStudyState(state: PersistedStudyState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordDailyChallenge(
  prev: PersistedStudyState,
  score: number,
  total: number,
  scope: UnitFilter
): PersistedStudyState {
  const today = getLocalDateKey();
  const yesterday = getYesterdayKey(today);

  let nextStreak = prev.currentStreak;
  if (prev.lastCompletedDate === today) {
    nextStreak = Math.max(1, prev.currentStreak);
  } else if (prev.lastCompletedDate === yesterday) {
    nextStreak = prev.currentStreak + 1;
  } else {
    nextStreak = 1;
  }

  const nextBest = Math.max(prev.bestStreak, nextStreak);
  const completedDates = prev.completedDates.includes(today)
    ? prev.completedDates
    : [...prev.completedDates, today];

  const record: ChallengeRecord = {
    date: today,
    score,
    total,
    scope,
    completedAt: new Date().toISOString(),
  };

  return {
    ...prev,
    currentStreak: nextStreak,
    bestStreak: nextBest,
    lastCompletedDate: today,
    completedDates,
    history: [record, ...prev.history].slice(0, 30),
  };
}

export function setFlashcardProgress(
  prev: PersistedStudyState,
  cardId: string,
  status: FlashcardStatus
): PersistedStudyState {
  return {
    ...prev,
    flashcardStatus: {
      ...prev.flashcardStatus,
      [cardId]: status,
    },
  };
}

export function formatWhatsAppSummary(params: {
  score: number;
  total: number;
  streak: number;
  scope: UnitFilter;
  breakdown: { label: string; correct: number; total: number }[];
  resultsPattern: boolean[];
}): string {
  const scopeLabel =
    params.scope === 'all'
      ? UNITS.map((u) => u.code).join(' + ')
      : getUnitById(params.scope)?.title ?? params.scope;

  const accuracy = Math.round((params.score / Math.max(1, params.total)) * 100);
  const dateStr = getLocalDateKey();
  const sequence = params.resultsPattern.map((ok) => (ok ? '[OK]' : '[X]')).join(' ');
  const breakdownLines = params.breakdown
    .filter((b) => b.total > 0)
    .map((b) => `- ${b.label}: ${b.correct}/${b.total}`)
    .join('\n');

  return [
    `EasyEnglish — Reto Diario (${dateStr})`,
    `Modulo: ${scopeLabel}`,
    `Resultado: ${params.score}/${params.total} (${accuracy}%)`,
    `Racha activa: ${params.streak} ${params.streak === 1 ? 'dia' : 'dias'}`,
    `Secuencia: ${sequence}`,
    breakdownLines ? `\nDetalle:\n${breakdownLines}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
