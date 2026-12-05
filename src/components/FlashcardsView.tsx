import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { FlashcardStatus, UnitFilter } from '../data/types';
import { getAllFlashcardDecks, getUnitById } from '../data/units';
import { playAudio } from '../utils/audio';

interface FlashcardsViewProps {
  unitFilter: UnitFilter;
  flashcardStatus: Record<string, FlashcardStatus>;
  onMarkCard: (cardId: string, status: FlashcardStatus) => void;
}

type StatusFilter = 'all' | 'pending' | 'review' | 'mastered';

export function FlashcardsView({
  unitFilter,
  flashcardStatus,
  onMarkCard,
}: FlashcardsViewProps) {
  const availableDecks = useMemo(
    () => getAllFlashcardDecks(unitFilter),
    [unitFilter]
  );

  const [selectedDeckId, setSelectedDeckId] = useState<string>(availableDecks[0]?.id ?? '');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const activeDeck =
    availableDecks.find((d) => d.id === selectedDeckId) ?? availableDecks[0];

  const deckStats = useMemo(() => {
    if (!activeDeck) return { total: 0, mastered: 0, review: 0, pending: 0 };
    let mastered = 0;
    let review = 0;
    for (const c of activeDeck.cards) {
      const st = flashcardStatus[c.id];
      if (st === 'mastered') mastered++;
      else if (st === 'review') review++;
    }
    return {
      total: activeDeck.cards.length,
      mastered,
      review,
      pending: activeDeck.cards.length - mastered - review,
    };
  }, [activeDeck, flashcardStatus]);

  const filteredCards = useMemo(() => {
    if (!activeDeck) return [];
    let list = activeDeck.cards.filter((c) => {
      const st = flashcardStatus[c.id] ?? 'new';
      if (statusFilter === 'all') return true;
      if (statusFilter === 'pending') return st === 'new';
      return st === statusFilter;
    });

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
    ? flashcardStatus[activeCard.id] ?? 'new'
    : 'new';

  const goToIndex = useCallback(
    (next: number) => {
      if (filteredCards.length === 0) return;
      const wrapped = (next + filteredCards.length) % filteredCards.length;
      setCardIndex(wrapped);
      setIsFlipped(false);
    },
    [filteredCards.length]
  );

  const handleMark = useCallback(
    (status: 'review' | 'mastered') => {
      if (!activeCard) return;
      onMarkCard(activeCard.id, status);
      setIsFlipped(false);
      if (statusFilter === 'all' && filteredCards.length > 1) {
        setCardIndex((prev) => (prev + 1) % filteredCards.length);
      }
    },
    [activeCard, onMarkCard, statusFilter, filteredCards.length]
  );

  // Desktop keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!activeCard) return;

      if (e.code === 'Space') {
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
    setCardIndex(0);
    setIsFlipped(false);
    setStatusFilter('all');
  };

  if (!activeDeck) return null;

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 sm:gap-3 pb-2.5 sm:pb-5 border-b border-[var(--border-hairline)]">
        <div className="space-y-0.5 sm:space-y-1">
          <h1 className="font-serif text-[28px] sm:text-3xl font-semibold text-[var(--text-ink)]">
            Flashcards por Mazo
          </h1>
          <p className="hidden sm:block text-sm leading-snug text-[var(--text-muted)] max-w-prose">
            Toca la tarjeta para girarla, escucha la pronunciación y clasifica entre Repasar o Dominado.
          </p>
        </div>
        <div className="text-sm font-mono tabular-nums text-[var(--text-muted)] shrink-0">
          Dominadas en este mazo: <strong className="text-[var(--accent-teal)]">{deckStats.mastered}</strong> / {deckStats.total}
        </div>
      </div>

      {/* Responsive Split: Horizontal Deck Rail on Mobile + Sidebar on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start">
        {/* Decks List */}
        <div className="lg:col-span-4 relative">
          <aside
            className="flex lg:flex-col gap-2.5 overflow-x-auto pb-1 pr-4 lg:pr-0 lg:pb-0 no-scrollbar"
            aria-label="Mazos disponibles"
          >
            {availableDecks.map((deck) => {
              const isSelected = deck.id === activeDeck.id;
              const masteredCount = deck.cards.filter(
                (c) => flashcardStatus[c.id] === 'mastered'
              ).length;
              const reviewCount = deck.cards.filter(
                (c) => flashcardStatus[c.id] === 'review'
              ).length;
              const pct = Math.round((masteredCount / Math.max(1, deck.cards.length)) * 100);
              const unitLabel = getUnitById(deck.unitId)?.code ?? deck.unitId;

              return (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => handleSelectDeck(deck.id)}
                  className={`min-w-[228px] max-w-[244px] lg:min-w-0 lg:max-w-none shrink-0 lg:w-full text-left p-2.5 sm:p-3.5 lg:p-4 rounded-2xl border transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    isSelected
                      ? 'bg-[var(--bg-surface)] border-[var(--text-ink)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--text-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
                    <span>{unitLabel}</span>
                    <span className="font-mono tabular-nums">
                      {masteredCount}/{deck.cards.length}
                      {reviewCount > 0 ? ` (${reviewCount} rep.)` : ''}
                    </span>
                  </div>
                  <h2 className="font-serif text-base font-semibold text-[var(--text-ink)] mt-1 line-clamp-2 leading-snug">
                    {deck.title}
                  </h2>
                  <p className="hidden lg:block text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">
                    {deck.description}
                  </p>
                  <div className="mt-1.5 sm:mt-2.5 lg:mt-3 h-1 w-full bg-[var(--bg-inset)] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isSelected ? 'bg-[var(--accent-teal-solid)]' : 'bg-[var(--text-subtle)]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </aside>
          <div
            aria-hidden="true"
            className="pointer-events-none lg:hidden absolute right-0 top-0 bottom-1 w-7 bg-gradient-to-l from-[var(--bg-paper)] to-transparent"
          />
        </div>

        {/* Active Study Stage */}
        <div className="lg:col-span-8 space-y-2.5 sm:space-y-4">
          {/* Deck Filter Toolbar */}
          <div className="relative">
            <div className="flex items-center sm:justify-between gap-1.5 sm:gap-2 overflow-x-auto whitespace-nowrap pr-6 sm:pr-0 sm:overflow-visible no-scrollbar">
              <div className="flex items-center gap-1.5 shrink-0 sm:flex-wrap" role="tablist">
                {(
                  [
                    { id: 'all', label: 'Todas', count: deckStats.total },
                    { id: 'pending', label: 'Pendientes', count: deckStats.pending },
                    { id: 'review', label: 'Repasar', count: deckStats.review },
                    { id: 'mastered', label: 'Dominadas', count: deckStats.mastered },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setStatusFilter(tab.id);
                        setCardIndex(0);
                        setIsFlipped(false);
                      }}
                      className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        active
                          ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                          : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`font-mono tabular-nums text-xs ${
                          active ? 'opacity-75' : 'text-[var(--text-subtle)]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsShuffled((s) => !s);
                  setShuffleSeed((n) => n + 1);
                  setCardIndex(0);
                  setIsFlipped(false);
                }}
                aria-pressed={isShuffled}
                className={`hidden sm:inline-flex min-h-[40px] px-3 py-1.5 rounded-xl border text-sm font-medium items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                  isShuffled
                    ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" strokeWidth={1.65} />
                <span>{isShuffled ? 'Mezclado' : 'Mezclar'}</span>
              </button>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none sm:hidden absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-[var(--bg-paper)] to-transparent"
            />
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
                  setCardIndex(0);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] text-sm font-medium focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
              >
                Ver todas las tarjetas
              </button>
            </div>
          ) : (
            <>
              {/* Counter + Mobile Shuffle + Current Status */}
              <div className="flex items-center justify-between gap-2 text-[13px] sm:text-sm text-[var(--text-muted)]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    Tarjeta <strong className="text-[var(--text-ink)]">{safeIndex + 1}</strong> de {filteredCards.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsShuffled((s) => !s);
                      setShuffleSeed((n) => n + 1);
                      setCardIndex(0);
                      setIsFlipped(false);
                    }}
                    aria-pressed={isShuffled}
                    className={`sm:hidden inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                      isShuffled
                        ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    <Shuffle className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                    <span>{isShuffled ? 'Mezclado' : 'Mezclar'}</span>
                  </button>
                </div>
                <span className="whitespace-nowrap shrink-0">
                  Estado:{' '}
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
              </div>

              {/* Tactile 3D Flip Card */}
              <div className="card-perspective">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsFlipped((f) => !f)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsFlipped((f) => !f);
                    }
                  }}
                  aria-label={isFlipped ? 'Mostrar frente de la tarjeta' : 'Girar tarjeta para ver respuesta'}
                  className={`grid grid-cols-1 grid-rows-1 w-full card-preserve-3d transition-transform duration-300 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] rounded-2xl ${
                    isFlipped ? 'card-rotate-y-180' : ''
                  }`}
                >
                  {/* Front Face */}
                  <div className="col-start-1 row-start-1 min-h-[212px] sm:min-h-[330px] card-backface-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-8 flex flex-col justify-between gap-3 sm:gap-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[var(--text-muted)]">
                        {activeCard.frontSubtitle ?? 'Frente'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playAudio(activeCard.audioFront, {
                            id: `fc-front-${activeCard.id}`,
                            slug: activeCard.audioFrontSlug,
                            fallbackText: activeCard.audioFrontFallback,
                          });
                        }}
                        aria-label={`Escuchar ${activeCard.audioFront}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-ink)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
                      >
                        <Volume2 className="w-4 h-4" strokeWidth={1.65} />
                      </button>
                    </div>

                    <div className="text-center space-y-2 py-1 sm:py-2">
                      <div className="font-serif text-4xl sm:text-[42px] font-semibold tracking-tight leading-tight text-[var(--text-ink)]">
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

                  {/* Back Face */}
                  <div className="col-start-1 row-start-1 min-h-[212px] sm:min-h-[330px] card-backface-hidden card-rotate-y-180 bg-[var(--card-back-bg)] text-[var(--card-back-text)] border border-[var(--card-back-border)] rounded-2xl p-4 sm:p-8 flex flex-col justify-between gap-3 sm:gap-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[var(--card-back-muted)]">Respuesta</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const targetText = activeCard.audioBack ?? activeCard.audioFront;
                          const targetSlug = activeCard.audioBack
                            ? activeCard.audioSlug
                            : activeCard.audioFrontSlug;
                          const targetFallback = activeCard.audioBack
                            ? activeCard.audioBackFallback
                            : activeCard.audioFrontFallback;
                          playAudio(targetText, {
                            id: `fc-back-${activeCard.id}`,
                            slug: targetSlug,
                            fallbackText: targetFallback,
                          });
                        }}
                        aria-label="Escuchar respuesta en inglés"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[var(--card-back-text)] hover:bg-white/20 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--card-back-accent)]"
                      >
                        <Volume2 className="w-4 h-4" strokeWidth={1.65} />
                      </button>
                    </div>

                    <div className="text-center space-y-2.5 py-1 sm:py-2">
                      <div className="font-serif text-[26px] sm:text-3xl font-semibold tracking-tight leading-snug">
                        {activeCard.backTitle}
                      </div>
                      {activeCard.backDetail && (
                        <p className="text-[15px] text-[var(--card-back-muted)] max-w-lg mx-auto leading-relaxed">
                          {activeCard.backDetail}
                        </p>
                      )}
                      {activeCard.exampleEn && (
                        <p className="text-sm font-mono text-[var(--card-back-accent)] pt-1">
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

              {/* Thumb-Friendly Controls */}
              <div className="grid grid-cols-12 gap-2.5 pt-0.5 sm:pt-1">
                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex - 1)}
                  aria-label="Tarjeta anterior"
                  className="col-span-2 min-h-[48px] sm:min-h-[52px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center hover:border-[var(--text-subtle)] active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.65} />
                </button>

                <button
                  type="button"
                  onClick={() => handleMark('review')}
                  className={`col-span-4 min-h-[48px] sm:min-h-[52px] px-3 rounded-xl border text-base font-medium inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                    currentCardStatus === 'review'
                      ? 'bg-[var(--accent-ochre-soft)] border-[var(--accent-ochre)] text-[var(--accent-ochre)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-ochre)]'
                  }`}
                >
                  <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.65} />
                  <span>Repasar</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMark('mastered')}
                  className={`col-span-4 min-h-[48px] sm:min-h-[52px] px-3 rounded-xl border text-base font-medium inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                    currentCardStatus === 'mastered'
                      ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                      : 'bg-[var(--accent-teal-solid)] border-[var(--accent-teal-solid)] text-white hover:bg-[var(--accent-teal-hover)]'
                  }`}
                >
                  <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Dominado</span>
                </button>

                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex + 1)}
                  aria-label="Siguiente tarjeta"
                  className="col-span-2 min-h-[48px] sm:min-h-[52px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-ink)] flex items-center justify-center hover:border-[var(--text-subtle)] active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.65} />
                </button>
              </div>

              <p className="hidden md:block text-center text-xs text-[var(--text-subtle)]">
                Atajos: Espacio para girar · Flechas para navegar · 1 Repasar · 2 Dominado
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
