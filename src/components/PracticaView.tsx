import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  ClassifyQuestion,
  EdSound,
  EdSoundQuestion,
  ErrorHunterQuestion,
  FillBlankQuestion,
  PracticeQuestion,
  QuestionKind,
  UnitFilter,
  WordOrderQuestion,
} from '../data/types';
import { buildDailyChallenge, getUnitById } from '../data/units';
import { answersMatch } from '../utils/answers';
import { stopAudio } from '../utils/audio';
import { formatWhatsAppSummary } from '../utils/storage';
import { AudioButton } from './AudioButton';
import { UnitScopeSwitch } from './UnitScopeSwitch';

interface PracticaViewProps {
  unitFilter: UnitFilter;
  onChangeUnitFilter: (unit: UnitFilter) => void;
  currentStreak: number;
  bestStreak: number;
  onCompleteChallenge: (score: number, total: number, scope: UnitFilter) => void;
}

interface AnswerLog {
  question: PracticeQuestion;
  isCorrect: boolean;
  userAnswerSummary: string;
  correctAnswerSummary: string;
}

const KIND_LABELS: Record<QuestionKind, string> = {
  'error-hunter': 'Caza-Errores',
  'word-order': 'Reordenar',
  'fill-blank': 'Completar',
  'ed-sound': 'Sonido -ed',
  classify: 'Clasificar',
};

const ED_COMPACT_HINTS: Record<EdSound, string> = {
  '/id/': 't / d · +1 sílaba',
  '/t/': 'sordas (k, p, s…)',
  '/d/': 'vocal o sonora',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function PracticaView({
  unitFilter,
  onChangeUnitFilter,
  currentStreak,
  bestStreak,
  onCompleteChallenge,
}: PracticaViewProps) {
  const [roundOffset, setRoundOffset] = useState(0);
  const questions = useMemo(
    () => buildDailyChallenge(unitFilter, roundOffset),
    [unitFilter, roundOffset]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersLog, setAnswersLog] = useState<AnswerLog[]>([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [lastWasCorrect, setLastWasCorrect] = useState(false);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);

  // Per-question interaction states
  const [ehSelectedTokenIdx, setEhSelectedTokenIdx] = useState<number | null>(null);
  const [ehWrongTapMsg, setEhWrongTapMsg] = useState<string | null>(null);
  const [ehSelectedCorrection, setEhSelectedCorrection] = useState<string | null>(null);

  const [woSelectedIndices, setWoSelectedIndices] = useState<number[]>([]);
  const [fbSelectedOption, setFbSelectedOption] = useState<string | null>(null);
  const [edSelectedSound, setEdSelectedSound] = useState<EdSound | null>(null);
  const [clsSelectedId, setClsSelectedId] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex];
  const feedbackRef = useRef<HTMLDivElement>(null);

  // Tras responder, lleva el feedback y el botón "Siguiente" a la vista
  // (dejando margen para la barra inferior fija en móvil).
  useEffect(() => {
    if (!isSubmitted) return;
    const raf = window.requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isSubmitted, currentIndex]);

  const resetQuestionInputs = () => {
    stopAudio();
    setIsSubmitted(false);
    setLastWasCorrect(false);
    setEhSelectedTokenIdx(null);
    setEhWrongTapMsg(null);
    setEhSelectedCorrection(null);
    setWoSelectedIndices([]);
    setFbSelectedOption(null);
    setEdSelectedSound(null);
    setClsSelectedId(null);
  };

  const startFreshChallenge = (nextScope: UnitFilter = unitFilter, incrementRound = true) => {
    if (nextScope !== unitFilter) {
      onChangeUnitFilter(nextScope);
    }
    if (incrementRound) {
      setRoundOffset((r) => r + 1);
    }
    setCurrentIndex(0);
    setAnswersLog([]);
    setFinished(false);
    setCopied(false);
    resetQuestionInputs();
  };

  const recordOutcome = (
    question: PracticeQuestion,
    isCorrect: boolean,
    userAnswerSummary: string,
    correctAnswerSummary: string
  ) => {
    setIsSubmitted(true);
    setLastWasCorrect(isCorrect);
    setAnswersLog((prev) => [
      ...prev,
      { question, isCorrect, userAnswerSummary, correctAnswerSummary },
    ]);
  };

  // Handlers per question type
  const handleErrorHunterTokenTap = (q: ErrorHunterQuestion, idx: number) => {
    if (isSubmitted) return;
    // Si la palabra incorrecta aparece repetida, cualquier aparición cuenta.
    if (idx === q.errorIndex || answersMatch(q.tokens[idx], q.errorWord)) {
      setEhSelectedTokenIdx(q.errorIndex);
      setEhWrongTapMsg(null);
    } else {
      setEhWrongTapMsg(
        `"${q.tokens[idx]}" está bien escrita. Busca la palabra o expresión incorrecta.`
      );
    }
  };

  const handleErrorHunterCorrection = (q: ErrorHunterQuestion, option: string) => {
    if (isSubmitted) return;
    setEhSelectedCorrection(option);
    const isCorrect = answersMatch(option, q.correctCorrection);
    recordOutcome(q, isCorrect, `${q.errorWord} → ${option}`, `${q.errorWord} → ${q.correctCorrection}`);
  };

  const handleWordOrderTapPool = (poolIdx: number) => {
    if (isSubmitted) return;
    if (woSelectedIndices.includes(poolIdx)) return;
    setWoSelectedIndices((prev) => [...prev, poolIdx]);
  };

  const handleWordOrderRemove = (posInAnswer: number) => {
    if (isSubmitted) return;
    setWoSelectedIndices((prev) => prev.filter((_, idx) => idx !== posInAnswer));
  };

  const handleWordOrderSubmit = (q: WordOrderQuestion) => {
    if (isSubmitted) return;
    const built = woSelectedIndices.map((i) => q.scrambledTokens[i]).join(' ');
    // Equivalentes aceptados: mayúsculas, espacios, puntuación final y contracciones.
    const isCorrect = answersMatch(built, [
      q.targetTokens.join(' '),
      q.correctSentence,
      ...(q.acceptedSentences ?? []),
    ]);
    recordOutcome(q, isCorrect, built.replace(/\s+([?.!,])/g, '$1'), q.correctSentence);
  };

  const handleFillBlankSelect = (q: FillBlankQuestion, option: string) => {
    if (isSubmitted) return;
    setFbSelectedOption(option);
    const isCorrect = answersMatch(option, q.correctOption);
    recordOutcome(q, isCorrect, option, q.correctOption);
  };

  const handleEdSoundSelect = (q: EdSoundQuestion, sound: EdSound) => {
    if (isSubmitted) return;
    setEdSelectedSound(sound);
    const isCorrect = sound === q.correctSound;
    recordOutcome(q, isCorrect, `${q.past}: ${sound}`, `${q.past}: ${q.correctSound}`);
  };

  const handleClassifySelect = (q: ClassifyQuestion, optionId: string) => {
    if (isSubmitted) return;
    setClsSelectedId(optionId);
    const isCorrect = optionId === q.correctOptionId;
    const label = (id: string) => q.options.find((o) => o.id === id)?.label ?? id;
    recordOutcome(q, isCorrect, `${q.item}: ${label(optionId)}`, `${q.item}: ${label(q.correctOptionId)}`);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      const finalScore = answersLog.filter((a) => a.isCorrect).length;
      onCompleteChallenge(finalScore, questions.length, unitFilter);
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      resetQuestionInputs();
    }
  };

  // Summary Metrics
  const score = answersLog.filter((a) => a.isCorrect).length;
  const accuracy = Math.round((score / Math.max(1, questions.length)) * 100);

  const breakdown = useMemo(() => {
    const kinds: QuestionKind[] = ['error-hunter', 'word-order', 'fill-blank', 'ed-sound', 'classify'];
    return kinds.map((k) => {
      const items = answersLog.filter((a) => a.question.kind === k);
      return {
        kind: k,
        label: KIND_LABELS[k],
        correct: items.filter((a) => a.isCorrect).length,
        total: items.length,
      };
    });
  }, [answersLog]);

  const handleCopyWhatsApp = async () => {
    const text = formatWhatsAppSummary({
      score,
      total: questions.length,
      streak: Math.max(1, currentStreak),
      scope: unitFilter,
      breakdown,
      resultsPattern: answersLog.map((a) => a.isCorrect),
    });

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {/* Header + Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-5 border-b border-[var(--border-hairline)]">
        <div className="space-y-0.5 sm:space-y-1">
          <h1 className="font-serif text-[28px] sm:text-3xl font-semibold text-[var(--text-ink)]">
            Práctica Diaria A1
          </h1>
          <p className="hidden sm:block text-sm text-[var(--text-muted)] max-w-prose">
            Reto de 10 ejercicios: caza-errores, reordenar oraciones, completar, sonido -ed y clasificar.
          </p>
        </div>

        <UnitScopeSwitch
          className="self-start lg:self-auto"
          value={unitFilter}
          onChange={(unit) => startFreshChallenge(unit, false)}
          allLabel="Mixto A1"
          ariaLabel="Alcance del reto de práctica"
        />
      </div>

      {/* Main Stage */}
      {!currentQuestion && !finished ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center">
          <p className="font-serif text-lg font-semibold text-[var(--text-ink)]">
            Esta unidad todavía no tiene ejercicios de práctica.
          </p>
        </div>
      ) : finished ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Summary Card */}
          <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-6">
            <div className="space-y-1">
              <span className="font-mono text-xs font-medium text-[var(--accent-teal)]">
                Reto diario completado
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text-ink)]">
                {score} de {questions.length} respuestas correctas
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Precisión del {accuracy}% — Resultado guardado localmente en tu dispositivo.
              </p>
            </div>

            {/* Key Metrics Strip */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--border-hairline)]">
              <div>
                <span className="block text-xs text-[var(--text-muted)]">Puntaje</span>
                <span className="block text-2xl font-semibold font-mono tabular-nums text-[var(--text-ink)] mt-0.5">
                  {score}/{questions.length}
                </span>
              </div>
              <div>
                <span className="block text-xs text-[var(--text-muted)]">Racha activa</span>
                <span className="inline-flex items-center gap-1.5 text-2xl font-semibold font-mono tabular-nums text-[var(--text-ink)] mt-0.5">
                  <Flame className="w-5 h-5 text-[var(--accent-ochre)]" strokeWidth={1.75} aria-hidden="true" />
                  {currentStreak}d
                </span>
              </div>
              <div>
                <span className="block text-xs text-[var(--text-muted)]">Mejor racha</span>
                <span className="block text-2xl font-semibold font-mono tabular-nums text-[var(--text-ink)] mt-0.5">
                  {bestStreak}d
                </span>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="space-y-2 pt-4 border-t border-[var(--border-hairline)]">
              <h3 className="font-serif text-sm font-semibold text-[var(--text-ink)]">
                Desglose por habilidad
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {breakdown
                  .filter((b) => b.total > 0)
                  .map((b) => (
                    <div
                      key={b.kind}
                      className="p-3 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-hairline)] flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-[var(--text-muted)]">{b.label}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-ink)]">
                        {b.correct}/{b.total}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="min-h-[48px] flex-1 px-5 py-3 rounded-xl bg-[var(--accent-teal-solid)] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-teal-hover)] active:scale-[0.99] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={1.75} />
                    <span>Copiado para WhatsApp</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={1.75} />
                    <span>Copiar resultado para WhatsApp</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => startFreshChallenge(unitFilter, true)}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-ink)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:border-[var(--text-subtle)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.65} />
                <span>Nuevo reto</span>
              </button>
            </div>
          </div>

          {/* Review Log */}
          <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-4">
            <h3 className="font-serif text-base font-semibold text-[var(--text-ink)]">
              Revisión de las {questions.length} respuestas
            </h3>
            <div className="divide-y divide-[var(--border-hairline)]">
              {answersLog.map((item, idx) => (
                <div key={`${item.question.id}-${idx}`} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[var(--text-muted)]">
                      {String(idx + 1).padStart(2, '0')} — {KIND_LABELS[item.question.kind]}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        item.isCorrect ? 'text-[var(--accent-teal)]' : 'text-[var(--accent-danger)]'
                      }`}
                    >
                      {item.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> Correcto
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> Revisar
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-ink)]">
                    {item.correctAnswerSummary}
                  </p>
                  {!item.isCorrect && (
                    <p className="text-xs text-[var(--text-muted)]">
                      Tu respuesta: <span className="text-[var(--accent-danger)]">{item.userAnswerSummary}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Progress Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-sm text-[var(--text-muted)]">
              <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap min-w-0">
                <span className="font-mono font-semibold tabular-nums text-[var(--text-ink)]">
                  {String(currentIndex + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[var(--text-ink)]">
                  {KIND_LABELS[currentQuestion.kind]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  {getUnitById(currentQuestion.unitId)?.code ?? currentQuestion.unitId}
                </span>
              </div>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0" aria-live="polite">
                Aciertos: <strong className="text-[var(--accent-teal)]">{score}</strong>
              </span>
            </div>
            <div className="h-1.5 w-full bg-[var(--border-hairline)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent-teal-solid)] transition-all duration-200"
                style={{ width: `${((currentIndex + (isSubmitted ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-7 space-y-5 sm:space-y-6">
            <p className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-ink)] leading-snug">
              {currentQuestion.prompt}
            </p>

            {/* TYPE 1: ERROR HUNTER */}
            {currentQuestion.kind === 'error-hunter' && (
              <div className="space-y-5">
                <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-hairline)] flex flex-wrap gap-2.5">
                  {currentQuestion.tokens.map((token, idx) => {
                    const isErrorFound = ehSelectedTokenIdx === idx;
                    const showResolved = isSubmitted && idx === currentQuestion.errorIndex;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleErrorHunterTokenTap(currentQuestion, idx)}
                        className={`min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl text-base sm:text-lg font-medium border transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                          showResolved
                            ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                            : isErrorFound
                              ? 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger)] text-[var(--accent-danger)] line-through'
                              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]'
                        }`}
                      >
                        {showResolved ? currentQuestion.correctCorrection : token}
                      </button>
                    );
                  })}
                </div>

                {ehWrongTapMsg && !isSubmitted && (
                  <p className="text-sm text-[var(--accent-ochre)] font-medium">
                    {ehWrongTapMsg}
                  </p>
                )}

                {ehSelectedTokenIdx === currentQuestion.errorIndex && !isSubmitted && (
                  <div className="space-y-3 pt-3 border-t border-[var(--border-hairline)]">
                    <p className="text-sm font-medium text-[var(--text-ink)]">
                      Detectaste &ldquo;{currentQuestion.errorWord}&rdquo;. Elige la forma correcta:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                      {currentQuestion.correctionOptions.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleErrorHunterCorrection(currentQuestion, opt)}
                          className="min-h-[54px] px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] text-base font-semibold text-[var(--text-ink)] transition-colors flex items-center justify-start gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                        >
                          <span className="font-mono text-xs text-[var(--text-subtle)] shrink-0">
                            {OPTION_LETTERS[idx]}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isSubmitted && ehSelectedCorrection && (
                  <p className="text-sm text-[var(--text-muted)]">
                    Oración correcta: <strong className="text-[var(--text-ink)]">{currentQuestion.correctedSentence}</strong>
                  </p>
                )}
              </div>
            )}

            {/* TYPE 2: WORD ORDER */}
            {currentQuestion.kind === 'word-order' && (
              <div className="space-y-5">
                <div className="font-mono text-sm font-medium text-[var(--accent-teal)]">
                  {currentQuestion.tagLabel}
                </div>

                {/* Answer Tray */}
                <div className="min-h-[80px] p-3.5 rounded-xl bg-[var(--bg-paper)] border border-dashed border-[var(--border-hairline)] flex flex-wrap items-center gap-2.5">
                  {woSelectedIndices.length === 0 ? (
                    <span className="text-sm text-[var(--text-subtle)]">
                      Toca las fichas de abajo en orden para construir la oración...
                    </span>
                  ) : (
                    woSelectedIndices.map((poolIdx, pos) => (
                      <button
                        key={`${poolIdx}-${pos}`}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleWordOrderRemove(pos)}
                        aria-label={`Quitar "${currentQuestion.scrambledTokens[poolIdx]}"`}
                        className="min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] text-base font-medium inline-flex items-center justify-center gap-2 active:scale-[0.97] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                      >
                        <span>{currentQuestion.scrambledTokens[poolIdx]}</span>
                        {!isSubmitted && (
                          <X className="w-3.5 h-3.5 opacity-60 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </button>
                    ))
                  )}
                </div>

                {/* Scrambled Pool */}
                <div className="flex flex-wrap gap-2.5">
                  {currentQuestion.scrambledTokens.map((token, poolIdx) => {
                    const used = woSelectedIndices.includes(poolIdx);
                    return (
                      <button
                        key={poolIdx}
                        type="button"
                        disabled={used || isSubmitted}
                        onClick={() => handleWordOrderTapPool(poolIdx)}
                        className={`min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl border text-base font-medium transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                          used
                            ? 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-transparent select-none'
                            : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]'
                        }`}
                      >
                        {token}
                      </button>
                    );
                  })}
                </div>

                {!isSubmitted && (
                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={woSelectedIndices.length !== currentQuestion.scrambledTokens.length}
                      onClick={() => handleWordOrderSubmit(currentQuestion)}
                      className={`min-h-[48px] flex-1 px-5 py-3 rounded-xl border text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                        woSelectedIndices.length === currentQuestion.scrambledTokens.length
                          ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] border-transparent hover:bg-[var(--btn-ink-hover)]'
                          : woSelectedIndices.length > 0
                            ? 'bg-[var(--bg-inset)] text-[var(--text-ink)] border-[var(--border-hairline)] cursor-not-allowed'
                            : 'bg-[var(--btn-disabled-bg)] text-[var(--btn-disabled-text)] border-[var(--btn-disabled-border)] cursor-not-allowed'
                      }`}
                    >
                      Comprobar orden
                    </button>
                    <button
                      type="button"
                      disabled={woSelectedIndices.length === 0}
                      onClick={() => setWoSelectedIndices([])}
                      className="min-h-[48px] px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-base font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] disabled:bg-[var(--btn-disabled-bg)] disabled:text-[var(--btn-disabled-text)] disabled:border-[var(--btn-disabled-border)] disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                    >
                      Limpiar
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TYPE 3: FILL BLANK */}
            {currentQuestion.kind === 'fill-blank' && (
              <div className="space-y-5">
                <div className="font-mono text-sm font-medium text-[var(--accent-teal)]">
                  {currentQuestion.categoryLabel}
                </div>

                <div className="p-5 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-hairline)] text-lg sm:text-xl font-medium text-[var(--text-ink)] leading-relaxed">
                  <span>{currentQuestion.sentenceBefore}</span>
                  <span
                    className={`inline-block min-w-[72px] text-center mx-1 px-2.5 py-0.5 rounded-lg border font-semibold ${
                      isSubmitted
                        ? lastWasCorrect
                          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                          : 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger)] text-[var(--accent-danger)]'
                        : 'bg-[var(--bg-surface)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                    }`}
                  >
                    {fbSelectedOption ?? '_____'}
                  </span>
                  <span>{currentQuestion.sentenceAfter}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = fbSelectedOption === opt;
                    const isRightOpt = answersMatch(opt, currentQuestion.correctOption);

                    let style = 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]';
                    if (isSubmitted) {
                      if (isRightOpt) {
                        style = 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]';
                      } else if (isPicked && !isRightOpt) {
                        style = 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger)] text-[var(--accent-danger)]';
                      } else {
                        style = 'bg-[var(--bg-paper)] border-[var(--border-hairline)] text-[var(--text-subtle)]';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleFillBlankSelect(currentQuestion, opt)}
                        className={`min-h-[54px] px-3 sm:px-4 py-3 rounded-xl border text-base font-semibold transition-colors flex items-center justify-start gap-2 sm:gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${style}`}
                      >
                        <span className="font-mono text-xs opacity-65 shrink-0">
                          {OPTION_LETTERS[idx]}.
                        </span>
                        <span className="leading-snug break-words">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TYPE 4: -ED SOUND CLASSIFIER */}
            {currentQuestion.kind === 'ed-sound' && (
              <div className="space-y-5">
                <div className="p-5 sm:p-6 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-sm text-[var(--text-muted)]">
                      {currentQuestion.base} ({currentQuestion.spanish})
                    </span>
                    <div className="font-serif text-4xl font-semibold text-[var(--text-ink)] mt-1">
                      {currentQuestion.past}
                    </div>
                  </div>
                  <AudioButton
                    text={currentQuestion.past}
                    slug={currentQuestion.audioSlug}
                    trackId={`quiz-ed-${currentQuestion.id}`}
                    label={`Escuchar “${currentQuestion.past}”`}
                    rate={0.85}
                    size="md"
                    variant="solid"
                    className="self-start sm:self-auto"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {(['/id/', '/t/', '/d/'] as EdSound[]).map((sound) => {
                    const isPicked = edSelectedSound === sound;
                    const isRight = sound === currentQuestion.correctSound;

                    let style = 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]';
                    if (isSubmitted) {
                      if (isRight) {
                        style = 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]';
                      } else if (isPicked && !isRight) {
                        style = 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger)] text-[var(--accent-danger)]';
                      } else {
                        style = 'bg-[var(--bg-paper)] border-[var(--border-hairline)] text-[var(--text-subtle)]';
                      }
                    }

                    return (
                      <button
                        key={sound}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleEdSoundSelect(currentQuestion, sound)}
                        className={`min-h-[82px] px-2 pt-3.5 pb-3 sm:px-3 rounded-xl border flex flex-col items-center justify-start gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${style}`}
                      >
                        <span className="font-mono text-xl sm:text-2xl font-semibold">{sound}</span>
                        <span className="text-xs leading-tight text-center text-[var(--text-muted)]">
                          {ED_COMPACT_HINTS[sound]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TYPE 5: CLASIFICACIÓN GENÉRICA (mismo estilo que el clasificador -ed) */}
            {currentQuestion.kind === 'classify' && (
              <div className="space-y-5">
                <div className="font-mono text-sm font-medium text-[var(--accent-teal)]">
                  {currentQuestion.categoryLabel}
                </div>
                <div className="p-5 sm:p-6 rounded-xl bg-[var(--bg-paper)] border border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    {currentQuestion.itemTranslation && (
                      <span className="text-sm text-[var(--text-muted)]">{currentQuestion.itemTranslation}</span>
                    )}
                    <div className="font-serif text-4xl font-semibold text-[var(--text-ink)] mt-1 break-words">
                      {currentQuestion.item}
                    </div>
                  </div>
                  {currentQuestion.audioText && (
                    <AudioButton
                      text={currentQuestion.audioText}
                      slug={currentQuestion.audioSlug}
                      trackId={`quiz-cls-${currentQuestion.id}`}
                      label={`Escuchar “${currentQuestion.item}”`}
                      rate={0.85}
                      size="md"
                      variant="solid"
                      className="self-start sm:self-auto"
                    />
                  )}
                </div>

                <div
                  className={`grid gap-2.5 sm:gap-3 ${
                    currentQuestion.options.length === 2
                      ? 'grid-cols-2'
                      : currentQuestion.options.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {currentQuestion.options.map((opt) => {
                    const isPicked = clsSelectedId === opt.id;
                    const isRight = opt.id === currentQuestion.correctOptionId;

                    let style = 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]';
                    if (isSubmitted) {
                      if (isRight) {
                        style = 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]';
                      } else if (isPicked && !isRight) {
                        style = 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger)] text-[var(--accent-danger)]';
                      } else {
                        style = 'bg-[var(--bg-paper)] border-[var(--border-hairline)] text-[var(--text-subtle)]';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleClassifySelect(currentQuestion, opt.id)}
                        className={`min-h-[82px] px-2 pt-3.5 pb-3 sm:px-3 rounded-xl border flex flex-col items-center justify-start gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${style}`}
                      >
                        <span className="font-mono text-lg sm:text-2xl font-semibold text-center leading-tight">
                          {opt.label}
                        </span>
                        {opt.hint && (
                          <span className="text-xs leading-tight text-center text-[var(--text-muted)]">
                            {opt.hint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Feedback Banner + Next CTA */}
            {isSubmitted && (
              <div
                ref={feedbackRef}
                role="status"
                className={`scroll-mb-mobile-nav p-4 rounded-xl border space-y-3 ${
                  lastWasCorrect
                    ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal-border)] text-[var(--accent-teal)]'
                    : 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger-border)] text-[var(--accent-danger)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      {lastWasCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                          <span>Correcto</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                          <span>Respuesta incorrecta</span>
                        </>
                      )}
                    </div>
                    <p className="text-[15px] leading-relaxed text-[var(--text-ink)]">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                  {currentQuestion.audioText && (
                    <AudioButton
                      text={currentQuestion.audioText}
                      slug={currentQuestion.audioSlug}
                      trackId={`fb-audio-${currentQuestion.id}`}
                      size="sm"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] text-base font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--btn-ink-hover)] active:scale-[0.99] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <span>
                    {currentIndex + 1 >= questions.length ? 'Ver resultado final' : 'Siguiente pregunta'}
                  </span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.65} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
