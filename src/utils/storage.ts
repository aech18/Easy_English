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

export function getDefaultStudyState(): PersistedStudyState {
  return {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    history: [],
    flashcardStatus: {},
    gappedReadingAnswers: {},
  };
}

export function loadStudyState(): PersistedStudyState {
  if (typeof window === 'undefined') return getDefaultStudyState();
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return getDefaultStudyState();
    const parsed = JSON.parse(raw) as Partial<PersistedStudyState>;

    const base = getDefaultStudyState();
    const merged: PersistedStudyState = {
      ...base,
      ...parsed,
      completedDates: Array.isArray(parsed.completedDates) ? parsed.completedDates : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      flashcardStatus:
        parsed.flashcardStatus && typeof parsed.flashcardStatus === 'object'
          ? parsed.flashcardStatus
          : {},
      gappedReadingAnswers:
        parsed.gappedReadingAnswers && typeof parsed.gappedReadingAnswers === 'object'
          ? parsed.gappedReadingAnswers
          : {},
    };

    // Validate streak freshness against today/yesterday
    const today = getLocalDateKey();
    const yesterday = getYesterdayKey(today);
    if (
      merged.lastCompletedDate &&
      merged.lastCompletedDate !== today &&
      merged.lastCompletedDate !== yesterday
    ) {
      merged.currentStreak = 0;
    }

    return merged;
  } catch {
    return getDefaultStudyState();
  }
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
