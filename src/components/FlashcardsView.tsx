import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCcw, Shuffle, Square, Volume2 } from 'lucide-react';
import { FlashcardItem, FlashcardStatus, UnitFilter } from '../data/types';
import { getAllFlashcardDecks, getUnitById } from '../data/units';
import { useAudioPlaying } from '../hooks/useAudioPlaying';
import { stopAudio, toggleAudio } from '../utils/audio';
import { UnitScopeSwitch } from './UnitScopeSwitch';

interface FlashcardsViewProps {
  unitFilter: UnitFilter;
  onChangeUnitFilter: (unit: UnitFilter) => void;
  flashcardStatus: Record<string, FlashcardStatus>;
  onMarkCard: (cardId: string, status: FlashcardStatus) => void;
}

type StatusFilter = 'all' | 'pending' | 'review' | 'mastered';

const STATUS_TABS: Array<{ id: StatusFilter; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'review', label: 'Repasar' },
  { id: 'mastered', label: 'Dominadas' },
];

function matchesFilter(status: FlashcardStatus, filter: StatusFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'pending') return status === 'new';
  return status === filter;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

function CardAudioButton({
  card,
  face,
  tone,
}: {
  card: FlashcardItem;
  face: 'front' | 'back';
  tone: 'paper' | 'inverse';
}) {
  const trackId = `fc-${face}-${card.id}`;
  const isPlaying = useAudioPlaying(trackId);

  const play = () => {
    if (face === 'front') {
      toggleAudio(card.audioFront, {
        id: trackId,
        slug: card.audioFrontSlug,
        fallbackText: card.audioFrontFallback,
      });
      return;
    }
    const hasBack = Boolean(card.audioBack);
    toggleAudio(card.audioBack ?? card.audioFront, {
      id: trackId,
      slug: hasBack ? card.audioSlug : card.audioFrontSlug,
      fallbackText: hasBack ? card.audioBackFallback : card.audioFrontFallback,
    });
  };

  const Icon = isPlaying ? Square : Volume2;
  const styles =
    tone === 'paper'
      ? isPlaying
        ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
        : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-ink)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)]'
      : isPlaying
        ? 'border-[var(--card-back-accent)] bg-white/15 text-[var(--card-back-accent)]'
        : 'border-white/15 bg-white/10 text-[var(--card-back-text)] hover:bg-white/20';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        play();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      aria-pressed={isPlaying}
      aria-label={
        isPlaying
          ? 'Detener audio'
          : face === 'front'
            ? `Escuchar ${card.audioFront}`
            : 'Escuchar respuesta en inglés'
      }
      className={`relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${styles}`}
    >
      <Icon
        className={isPlaying ? 'w-3 h-3 fill-current' : 'w-4 h-4'}
        strokeWidth={isPlaying ? 2 : 1.65}
        aria-hidden="true"
      />
      {isPlaying && <span className="audio-live-dot" aria-hidden="true" />}
    </button>
  );
}

export function FlashcardsView({
  unitFilter,
  onChangeUnitFilter,
  flashcardStatus,
  onMarkCard,
}: FlashcardsViewProps) {
  const availableDecks = useMemo(() => getAllFlashcardDecks(unitFilter), [unitFilter]);

  const [selectedDeckId, setSelectedDeckId] = useState<string>(availableDecks[0]?.id ?? '');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const activeDeck = availableDecks.find((d) => d.id === selectedDeckId) ?? availableDecks[0];

  const deckStats = useMemo(() => {
    if (!activeDeck) return { all: 0, mastered: 0, review: 0, pending: 0 };
    let mastered = 0;
    let review = 0;
    for (const c of activeDeck.cards) {
      const st = flashcardStatus[c.id];
      if (st === 'mastered') mastered++;
      else if (st === 'review') review++;
    }
    return {
      all: activeDeck.cards.length,
      mastered,
      review,
      pending: activeDeck.cards.length - mastered - review,
    };
  }, [activeDeck, flashcardStatus]);

  const filteredCards = useMemo(() => {
    if (!activeDeck) return [];
    let list = activeDeck.cards.filter((c) =>
      matchesFilter(flashcardStatus[c.id] ?? 'new', statusFilter)
    );
    if (isShuffled) {
      const copy = [...list];
      let s = shuffleSeed * 9301 + 49297;
      for (let i = copy.length - 1; i > 0; i--) {
        s = (s * 16807) % 2147483647;
        const j = s % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      list = copy;
    }
    return list;
  }, [activeDeck, flashcardStatus, statusFilter, isShuffled, shuffleSeed]);

  const safeIndex = filteredCards.length > 0 ? Math.min(cardIndex, filteredCards.length - 1) : 0;
  const activeCard = filteredCards[safeIndex];
  const currentCardStatus: FlashcardStatus = activeCard
    ? (flashcardStatus[activeCard.id] ?? 'new')
    : 'new';

  const resetPosition = () => {
    stopAudio();
    setCardIndex(0);
    setIsFlipped(false);
  };

  const goToIndex = useCallback(
    (next: number) => {
      if (filteredCards.length === 0) return;
      stopAudio();
      setCardIndex((next + filteredCards.length) % filteredCards.length);
      setIsFlipped(false);
    },
    [filteredCards.length]
  );

  const handleMark = useCallback(
    (status: 'review' | 'mastered') => {
      if (!activeCard) return;
      onMarkCard(activeCard.id, status);
      stopAudio();
      setIsFlipped(false);
      // Si la tarjeta sigue en el filtro actual, avanzamos; si sale del filtro,
      // la lista se acorta y el mismo índice ya apunta a la siguiente.
      if (matchesFilter(status, statusFilter) && filteredCards.length > 1) {
        setCardIndex((prev) => (Math.min(prev, filteredCards.length - 1) + 1) % filteredCards.length);
      }
    },
    [activeCard, onMarkCard, statusFilter, filteredCards.length]
  );

  const toggleShuffle = () => {
    setIsShuffled((s) => !s);
    setShuffleSeed((n) => n + 1);
    resetPosition();
  };

  // Atajos de teclado (escritorio)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (isTypingTarget(e.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (!activeCard) return;

      const target = e.target instanceof HTMLElement ? e.target : null;
      const onOtherControl =
        target !== null && target.closest('button, a, [role="button"]') !== null && !target.closest('[data-flashcard]');

      if (e.code === 'Space') {
        // Espacio sobre otro botón debe activar ese botón, no girar la tarjeta.
        if (onOtherControl) return;
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        goToIndex(safeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        goToIndex(safeIndex - 1);
      } else if (e.key === '1') {
        handleMark('review');
      } else if (e.key === '2') {
        handleMark('mastered');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCard, goToIndex, handleMark, safeIndex]);

  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setStatusFilter('all');
    resetPosition();
  };

  const handleChangeScope = (unit: UnitFilter) => {
    onChangeUnitFilter(unit);
    setSelectedDeckId('');
    setStatusFilter('all');
    resetPosition();
  };

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-5 border-b border-[var(--border-hairline)]">
        <div className="space-y-0.5 sm:space-y-1">
          <h1 className="font-serif text-[28px] sm:text-3xl font-semibold text-[var(--text-ink)]">
            Flashcards por Mazo
          </h1>
          <p className="hidden sm:block text-sm leading-snug text-[var(--text-muted)] max-w-prose">
            Toca la tarjeta para girarla, escucha la pronunciación y clasifica entre Repasar o Dominado.
          </p>
        </div>
        <UnitScopeSwitch
          className="self-start sm:self-auto"
          value={unitFilter}
          onChange={handleChangeScope}
          allLabel="Todas"
          ariaLabel="Unidad de los mazos"
        />
      </div>

      {!activeDeck ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center">
          <p className="font-serif text-lg font-semibold text-[var(--text-ink)]">
            Esta unidad todavía no tiene mazos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start">
          {/* Mazos: carril horizontal en móvil, lista en escritorio */}
          <div className="lg:col-span-4 relative">
            <div
              className="flex lg:flex-col gap-2.5 overflow-x-auto pb-1 pr-6 lg:pr-0 lg:pb-0 no-scrollbar snap-x lg:snap-none"
              role="group"
              aria-label="Mazos disponibles"
            >
              {availableDecks.map((deck) => {
                const isSelected = deck.id === activeDeck.id;
                let masteredCount = 0;
                let reviewCount = 0;
                for (const c of deck.cards) {
                  const st = flashcardStatus[c.id];
                  if (st === 'mastered') masteredCount++;
                  else if (st === 'review') reviewCount++;
                }
                const pct = Math.round((masteredCount / Math.max(1, deck.cards.length)) * 100);
                const unitLabel = getUnitById(deck.unitId)?.code ?? deck.unitId;

                return (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => handleSelectDeck(deck.id)}
                    aria-pressed={isSelected}
                    className={`snap-start min-w-[232px] max-w-[248px] lg:min-w-0 lg:max-w-none shrink-0 lg:w-full text-left p-3 sm:p-3.5 lg:p-4 rounded-2xl border transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                      isSelected
                        ? 'bg-[var(--bg-surface)] border-[var(--text-ink)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--text-subtle)]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
                      <span>{unitLabel}</span>
                      <span className="font-mono tabular-nums">
                        {masteredCount}/{deck.cards.length}
                        {reviewCount > 0 ? ` · ${reviewCount} rep.` : ''}
                      </span>
                    </span>
                    <span className="block font-serif text-base font-semibold text-[var(--text-ink)] mt-1 line-clamp-2 leading-snug">
                      {deck.title}
                    </span>
                    <span className="hidden lg:block text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">
                      {deck.description}
                    </span>
                    <span className="block mt-2 lg:mt-3 h-1 w-full bg-[var(--bg-inset)] rounded-full overflow-hidden">
                      <span
                        className={`block h-full transition-[width] duration-200 ${
                          isSelected ? 'bg-[var(--accent-teal-solid)]' : 'bg-[var(--text-subtle)]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none lg:hidden absolute right-0 top-0 bottom-1 w-6 bg-gradient-to-l from-[var(--bg-paper)] to-transparent"
            />
          </div>

          {/* Escenario de estudio */}
          <div className="lg:col-span-8 space-y-3 sm:space-y-4">
            {/* Filtros de estado: 4 columnas fijas, nunca se recortan */}
            <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap" role="group" aria-label="Filtrar tarjetas por estado">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStatusFilter(tab.id);
                      resetPosition();
                    }}
                    className={`min-h-[52px] sm:min-h-[40px] px-1 sm:px-3 py-1 rounded-xl text-[13px] sm:text-sm font-medium leading-tight whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                      active
                        ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`font-mono tabular-nums text-xs ${active ? 'opacity-80' : 'text-[var(--text-subtle)]'}`}>
                      {deckStats[tab.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Contador + Mezclar (siempre visible) + Estado */}
            <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm text-[var(--text-muted)]">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-pressed={isShuffled}
                  className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    isShuffled
                      ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  <Shuffle className="w-4 h-4 shrink-0" strokeWidth={1.65} aria-hidden="true" />
                  <span>{isShuffled ? 'Mezclado' : 'Mezclar'}</span>
                </button>
                {activeCard && (
                  <span className="font-mono tabular-nums whitespace-nowrap" aria-live="polite">
                    <strong className="text-[var(--text-ink)]">{safeIndex + 1}</strong> / {filteredCards.length}
                  </span>
                )}
              </div>
              {activeCard && (
                <span className="whitespace-nowrap shrink-0">
                  <span className="hidden sm:inline">Estado: </span>
                  <strong
                    className={
                      currentCardStatus === 'mastered'
                        ? 'text-[var(--accent-teal)]'
                        : currentCardStatus === 'review'
                          ? 'text-[var(--accent-ochre)]'
                          : 'text-[var(--text-muted)]'
                    }
                  >
                    {currentCardStatus === 'mastered'
                      ? 'Dominado'
                      : currentCardStatus === 'review'
                        ? 'Repasar'
                        : 'Sin revisar'}
                  </strong>
                </span>
              )}
            </div>

            {!activeCard ? (
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center space-y-3">
                <p className="font-serif text-lg font-semibold text-[var(--text-ink)]">
                  No hay tarjetas en este filtro
                </p>
                <p className="text-sm text-[var(--text-muted)]">
                  Cambia a &ldquo;Todas&rdquo; para ver el mazo completo o elige otro mazo.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    resetPosition();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  Ver todas las tarjetas
                </button>
              </div>
            ) : (
              <>
                {/* Tarjeta 3D: se re-monta por tarjeta para no revelar la respuesta al navegar */}
                <div className="card-perspective">
                  <div
                    key={activeCard.id}
                    data-flashcard
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsFlipped((f) => !f)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsFlipped((f) => !f);
                      }
                    }}
                    aria-pressed={isFlipped}
                    aria-label={isFlipped ? 'Mostrar frente de la tarjeta' : 'Girar tarjeta para ver la respuesta'}
                    className={`grid grid-cols-1 grid-rows-1 w-full card-preserve-3d transition-transform duration-300 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] rounded-2xl ${
                      isFlipped ? 'card-rotate-y-180' : ''
                    }`}
                  >
                    {/* Frente */}
                    <div
                      inert={isFlipped}
                      className="col-start-1 row-start-1 min-h-[240px] sm:min-h-[330px] card-backface-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-8 flex flex-col justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-[var(--text-muted)]">
                          {activeCard.frontSubtitle ?? 'Frente'}
                        </span>
                        <CardAudioButton card={activeCard} face="front" tone="paper" />
                      </div>

                      <div className="text-center space-y-2 py-1 sm:py-2">
                        <div className="font-serif text-[34px] sm:text-[42px] font-semibold tracking-tight leading-tight text-[var(--text-ink)] break-words text-balance">
                          {activeCard.frontTitle}
                        </div>
                        {activeCard.frontMeta && (
                          <p className="text-base text-[var(--text-muted)]">{activeCard.frontMeta}</p>
                        )}
                      </div>

                      <div className="text-center text-[13px] text-[var(--text-subtle)]">
                        Toca la tarjeta para ver la respuesta
                      </div>
                    </div>

                    {/* Reverso */}
                    <div
                      inert={!isFlipped}
                      className="col-start-1 row-start-1 min-h-[240px] sm:min-h-[330px] card-backface-hidden card-rotate-y-180 bg-[var(--card-back-bg)] text-[var(--card-back-text)] border border-[var(--card-back-border)] rounded-2xl p-4 sm:p-8 flex flex-col justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-[var(--card-back-muted)]">Respuesta</span>
                        <CardAudioButton card={activeCard} face="back" tone="inverse" />
                      </div>

                      <div className="text-center space-y-2.5 py-1 sm:py-2">
                        <div className="font-serif text-[26px] sm:text-3xl font-semibold tracking-tight leading-snug break-words text-balance">
                          {activeCard.backTitle}
                        </div>
                        {activeCard.backDetail && (
                          <p className="text-[15px] text-[var(--card-back-muted)] max-w-lg mx-auto leading-relaxed">
                            {activeCard.backDetail}
                          </p>
                        )}
                        {activeCard.exampleEn && (
                          <p className="text-sm font-mono text-[var(--card-back-accent)] pt-1 break-words">
                            {activeCard.exampleEn}
                          </p>
                        )}
                      </div>

                      <div className="text-center text-[13px] text-[var(--card-back-muted)]">
                        Toca para volver al frente
                      </div>
                    </div>
                  </div>
                </div>

                {/* Controles al alcance del pulgar */}
                <div className="grid grid-cols-12 gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => goToIndex(safeIndex - 1)}
                    aria-label="Tarjeta anterior"
                    className="col-span-2 min-h-[52px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center hover:border-[var(--text-subtle)] active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={1.65} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMark('review')}
                    aria-pressed={currentCardStatus === 'review'}
                    className={`col-span-4 min-h-[52px] px-2 rounded-xl border text-base font-medium inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                      currentCardStatus === 'review'
                        ? 'bg-[var(--accent-ochre-soft)] border-[var(--accent-ochre)] text-[var(--accent-ochre)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-ochre)]'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.65} aria-hidden="true" />
                    <span>Repasar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMark('mastered')}
                    aria-pressed={currentCardStatus === 'mastered'}
                    className={`col-span-4 min-h-[52px] px-2 rounded-xl border text-base font-medium inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                      currentCardStatus === 'mastered'
                        ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                        : 'bg-[var(--accent-teal-solid)] border-[var(--accent-teal-solid)] text-white hover:bg-[var(--accent-teal-hover)]'
                    }`}
                  >
                    <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Dominado</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToIndex(safeIndex + 1)}
                    aria-label="Siguiente tarjeta"
                    className="col-span-2 min-h-[52px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center hover:border-[var(--text-subtle)] active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={1.65} aria-hidden="true" />
                  </button>
                </div>

                <p className="hidden md:block text-center text-xs text-[var(--text-subtle)]">
                  Atajos: Espacio para girar · Flechas para navegar · 1 Repasar · 2 Dominado
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
