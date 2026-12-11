import { memo, useMemo, useState } from 'react';
import { Check, ChevronDown, RotateCcw, Volume2, X } from 'lucide-react';
import {
  AlphabetEntry,
  GappedReadingData,
  GrammarCardData,
  PenfriendModel,
  ReadingPassage,
  SymbolEntry,
  VocabItem,
} from '../data/types';
import { cleanSpeechForm, getUnitById } from '../data/units';
import { useAudioPlaying } from '../hooks/useAudioPlaying';
import { DESKTOP_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { toggleAudio } from '../utils/audio';
import { AudioButton } from './AudioButton';

export interface PenfriendEntry {
  unitId: string;
  model: PenfriendModel;
}

interface GrammarCardsProps {
  cards: GrammarCardData[];
  readings: ReadingPassage[];
  gappedReadings: GappedReadingData[];
  penfriends: PenfriendEntry[];
  gappedAnswers: Record<number, string>;
  onUpdateGappedAnswer: (gap: number, letter: string) => void;
  onResetGappedAnswers: () => void;
  openIds: Record<string, boolean>;
  onToggleCard: (id: string) => void;
}

function formatGrammarText(text: string) {
  const normalized = text.replace(/\s*->\s*/g, ' → ');
  const parts = normalized.split(/((?:\b(?:agregar|añadir|por|en|con)|\+)\s+-[a-z]+\b)/gi);
  return parts.map((part, idx) =>
    /^(?:\b(?:agregar|añadir|por|en|con)|\+)\s+-[a-z]+\b$/i.test(part) ? (
      <span key={idx} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function GrammarCards({
  cards,
  readings,
  gappedReadings,
  penfriends,
  gappedAnswers,
  onUpdateGappedAnswer,
  onResetGappedAnswers,
  openIds,
  onToggleCard,
}: GrammarCardsProps) {
  const [checkedGaps, setCheckedGaps] = useState(false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  const filledCount = Object.keys(gappedAnswers).filter((k) => Boolean(gappedAnswers[Number(k)])).length;

  const penfriendByUnit = useMemo(
    () => new Map(penfriends.map((entry) => [entry.unitId, entry])),
    [penfriends]
  );
  const standalonePenfriends = useMemo(
    () => penfriends.filter((entry) => !gappedReadings.some((g) => g.unitId === entry.unitId)),
    [penfriends, gappedReadings]
  );

  const isWideTableCard = (card: GrammarCardData): boolean =>
    card.blocks.filter((b) => (b.table?.headers.length ?? 0) >= 4).length >= 2 ||
    card.blocks.some((b) => (b.table?.headers.length ?? 0) >= 4 && (b.table?.rows.length ?? 0) >= 5);

  const compactCards = useMemo(() => cards.filter((c) => !isWideTableCard(c)), [cards]);
  const wideCards = useMemo(() => cards.filter(isWideTableCard), [cards]);
  const leftCards = useMemo(() => compactCards.filter((_, idx) => idx % 2 === 0), [compactCards]);
  const rightCards = useMemo(() => compactCards.filter((_, idx) => idx % 2 === 1), [compactCards]);

  const renderCard = (card: GrammarCardData) => {
    const isOpen = Boolean(openIds[card.id]);
    const unitLabel = getUnitById(card.unitId)?.code ?? card.unitId;
    return (
      <article
        key={card.id}
        data-study-anchor={`grammar-card-${card.id}`}
        className="scroll-mt-20 md:scroll-mt-24 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden"
      >
        <button
          type="button"
          onClick={() => onToggleCard(card.id)}
          aria-expanded={isOpen}
          className="w-full min-h-[68px] p-4 sm:p-5 text-left flex items-start justify-between gap-4 hover:bg-[var(--bg-paper)] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
              <span className="font-mono font-semibold tracking-tight text-[var(--accent-teal)]">
                {card.number}.
              </span>
              <span>{unitLabel}</span>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[var(--text-ink)] leading-snug">
              {card.title}
            </h3>
            <p className="text-base text-[var(--text-muted)] leading-relaxed">
              {card.summary}
            </p>
          </div>
          <span
            className={`mt-1 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[var(--accent-teal)]' : ''
            }`}
            aria-hidden="true"
          >
            <ChevronDown className="w-4 h-4" strokeWidth={1.65} />
          </span>
        </button>

        {isOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[var(--border-hairline)] space-y-5">
            {card.blocks.map((block, bIdx) => (
              <div key={bIdx} className="space-y-2.5">
                <h4 className="text-base font-semibold text-[var(--text-ink)]">
                  {block.heading}
                </h4>

                {block.body && (
                  <p className="text-base text-[var(--text-muted)] leading-relaxed max-w-prose">
                    {formatGrammarText(block.body)}
                  </p>
                )}

                {block.callout && (
                  <div className="p-3.5 rounded-r-xl border-l-[3px] border-[var(--accent-ochre)] bg-[var(--accent-ochre-soft)] text-base text-[var(--text-ink)] leading-relaxed">
                    {formatGrammarText(block.callout)}
                  </div>
                )}

                {block.table && (
                  <>
                    {block.table.headers.length >= 3 && (
                      <div className="sm:hidden divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl overflow-hidden bg-[var(--bg-paper)]">
                        {block.table.rows.map((row, rIdx) => (
                          <div key={rIdx} className="p-3 space-y-1.5">
                            <div className="text-base font-semibold text-[var(--text-ink)]">
                              {formatGrammarText(row[0])}
                            </div>
                            <div className="space-y-1">
                              {row.slice(1).map((cell, cIdx) => (
                                <div key={cIdx} className="text-[15px] leading-relaxed">
                                  <span className="text-sm font-medium text-[var(--text-subtle)]">
                                    {block.table!.headers[cIdx + 1]}:{' '}
                                  </span>
                                  <span className="text-[var(--text-ink)]">{formatGrammarText(cell)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div
                      className={`${
                        block.table.headers.length >= 3 ? 'hidden sm:block ' : ''
                      }overflow-x-auto border border-[var(--border-hairline)] rounded-xl`}
                    >
                      <table className="w-full text-left border-collapse text-sm sm:text-[15px]">
                        <thead>
                          <tr className="bg-[var(--bg-paper)] border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                            {block.table.headers.map((h, hIdx) => (
                              <th key={hIdx} className="py-2.5 px-3 font-medium leading-snug align-bottom">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {block.table.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-2.5 px-3 align-top leading-relaxed ${
                                    cIdx === 0
                                      ? `font-semibold text-[var(--text-ink)]${
                                          cell.length <= 14 ? ' whitespace-nowrap' : ''
                                        }`
                                      : 'text-[var(--text-muted)]'
                                  }`}
                                >
                                  {formatGrammarText(cell)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {block.bullets && (
                  <ul className="space-y-1.5 text-base text-[var(--text-muted)] leading-relaxed list-disc pl-4 max-w-prose">
                    {block.bullets.map((b, idx) => (
                      <li key={idx}>{formatGrammarText(b)}</li>
                    ))}
                  </ul>
                )}

                {block.examples && (
                  <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl overflow-hidden">
                    {block.examples.map((ex, eIdx) => (
                      <div
                        key={eIdx}
                        className="p-3 flex items-center justify-between gap-3 bg-[var(--bg-surface)]"
                      >
                        <div className="min-w-0">
                          <p className="text-base font-medium text-[var(--text-ink)]">{ex.en}</p>
                          {ex.es && (
                            <p className="text-[15px] text-[var(--text-muted)] mt-0.5">
                              {formatGrammarText(ex.es)}
                            </p>
                          )}
                        </div>
                        <AudioButton
                          text={ex.en}
                          trackId={`ex-${card.id}-${bIdx}-${eIdx}`}
                          size="sm"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-10">
      {/* Quick Grammar Rule Cards */}
      {cards.length > 0 && (
        <section aria-labelledby="grammar-rules-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="grammar-rules-heading" className="font-serif text-2xl sm:text-[28px] font-semibold text-[var(--text-ink)]">
              Reglas Rápidas de Gramática
            </h2>
            <span className="font-mono text-sm tabular-nums text-[var(--text-subtle)]">
              {cards.length} fichas
            </span>
          </div>

          {isDesktop ? (
            /* Escritorio: dos columnas independientes + fichas densas a ancho completo */
            <div className="space-y-4">
              {compactCards.length > 0 && (
                <div className="grid grid-cols-2 gap-4 items-start">
                  <div className="space-y-4">{leftCards.map(renderCard)}</div>
                  <div className="space-y-4">{rightCards.map(renderCard)}</div>
                </div>
              )}
              {wideCards.length > 0 && <div className="space-y-4">{wideCards.map(renderCard)}</div>}
            </div>
          ) : (
            /* Móvil/tablet: una sola columna en orden secuencial */
            <div className="space-y-4">{cards.map(renderCard)}</div>
          )}
        </section>
      )}

      {/* Interactive Gapped Reading + Writing Model */}
      {gappedReadings.map((gapped) => {
        const penfriend = penfriendByUnit.get(gapped.unitId);
        const totalGaps = Object.keys(gapped.answers).length;
        const letters = gapped.options.map((o) => o.letter);
        const letterRange =
          letters.length > 1 ? `${letters[0]}–${letters[letters.length - 1]}` : letters[0] ?? '';
        return (
          <section
            key={gapped.id}
            data-study-anchor={`gapped-section-${gapped.id}`}
            aria-labelledby={`gapped-heading-${gapped.id}`}
            className="scroll-mt-20 md:scroll-mt-24 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2
                  id={`gapped-heading-${gapped.id}`}
                  className="font-serif text-2xl sm:text-[28px] font-semibold text-[var(--text-ink)]"
                >
                  Lectura con Huecos — {gapped.title}
                </h2>
                <p className="text-base text-[var(--text-muted)] mt-0.5">
                  Elige la oración ({letterRange}) que encaja en cada hueco por cohesión léxica.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCheckedGaps(true)}
                  disabled={filledCount === 0}
                  className="min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] border-transparent hover:bg-[var(--btn-ink-hover)] disabled:bg-[var(--btn-disabled-bg)] disabled:text-[var(--btn-disabled-text)] disabled:border-[var(--btn-disabled-border)] disabled:cursor-not-allowed"
                >
                  Comprobar ({filledCount}/{totalGaps})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetGappedAnswers();
                    setCheckedGaps(false);
                  }}
                  aria-label="Reiniciar lectura con huecos"
                  title="Reiniciar"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={1.65} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-6 space-y-4">
                {gapped.paragraphs.map((p, pIdx) => (
                  <p key={pIdx} className="text-base leading-[1.9] text-[var(--text-ink)] max-w-prose">
                    {p.segments.map((seg, sIdx) => {
                      if (typeof seg === 'string') return <span key={sIdx}>{seg}</span>;
                      const gapNum = seg.gapNumber;
                      const chosen = gappedAnswers[gapNum] || '';
                      const expected = gapped.answers[gapNum];
                      const isCorrect = checkedGaps && expected !== undefined && chosen === expected.letter;
                      const isWrong =
                        checkedGaps && expected !== undefined && chosen !== '' && chosen !== expected.letter;

                      return (
                        <span key={sIdx} className="inline-flex items-center gap-1 mx-1 align-middle whitespace-nowrap">
                          <label htmlFor={`gap-select-${gapped.id}-${gapNum}`} className="sr-only">
                            Hueco {gapNum}
                          </label>
                          <select
                            id={`gap-select-${gapped.id}-${gapNum}`}
                            value={chosen}
                            onChange={(e) => {
                              onUpdateGappedAnswer(gapNum, e.target.value);
                              setCheckedGaps(false);
                            }}
                            className={`min-h-[44px] px-2 py-1 rounded-lg border font-mono text-sm font-semibold outline-none transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                              isCorrect
                                ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]'
                                : isWrong
                                  ? 'bg-[var(--accent-danger-soft)] border-[var(--accent-danger)] text-[var(--accent-danger)]'
                                  : 'bg-[var(--bg-paper)] border-[var(--border-hairline)] text-[var(--text-ink)] focus:border-[var(--accent-teal)]'
                            }`}
                          >
                            <option value="">[{gapNum}]</option>
                            {gapped.options.map((o) => (
                              <option key={o.letter} value={o.letter}>
                                [{gapNum}] {o.letter}
                              </option>
                            ))}
                          </select>
                          {isCorrect && (
                            <Check className="w-4 h-4 text-[var(--accent-teal)]" strokeWidth={2} aria-label="Correcto" />
                          )}
                          {isWrong && (
                            <X className="w-4 h-4 text-[var(--accent-danger)]" strokeWidth={2} aria-label="Incorrecto" />
                          )}
                        </span>
                      );
                    })}
                  </p>
                ))}

                {checkedGaps && (
                  <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2" aria-live="polite">
                    <h4 className="text-sm font-semibold text-[var(--text-ink)]">
                      Clave de cohesión léxica (Distractores: {gapped.distractors.join(' y ')})
                    </h4>
                    <ul className="space-y-1 text-sm text-[var(--text-muted)]">
                      {Object.keys(gapped.answers)
                        .map(Number)
                        .sort((x, y) => x - y)
                        .map((num) => {
                          const ans = gapped.answers[num];
                          return (
                            <li key={num}>
                              <span className="font-mono font-semibold text-[var(--accent-teal)]">
                                [{num}] {ans.letter}:
                              </span>{' '}
                              {ans.cue}
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 space-y-3">
                  <h3 className="font-serif text-lg font-semibold text-[var(--text-ink)]">
                    Opciones ({letterRange})
                  </h3>
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {gapped.options.map((opt) => (
                      <div key={opt.letter} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3">
                        <span className="font-mono text-sm font-semibold text-[var(--accent-teal)] mt-0.5 shrink-0">
                          {opt.letter}.
                        </span>
                        <p className="text-[15px] text-[var(--text-muted)] leading-relaxed">{opt.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {penfriend && <PenfriendCard entry={penfriend} />}
              </div>
            </div>
          </section>
        );
      })}

      {/* Modelos de Writing sin lectura con huecos asociada (futuras unidades) */}
      {standalonePenfriends.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {standalonePenfriends.map((entry) => (
            <PenfriendCard key={entry.unitId} entry={entry} />
          ))}
        </div>
      )}

      {/* Comprehension Readings */}
      {readings.length > 0 && (
        <section
          data-study-anchor="readings-section"
          aria-labelledby="readings-heading"
          className="scroll-mt-20 md:scroll-mt-24 space-y-4"
        >
          <div>
            <h2 id="readings-heading" className="font-serif text-2xl sm:text-[28px] font-semibold text-[var(--text-ink)]">
              Lecturas de Comprensión
            </h2>
            <p className="text-base text-[var(--text-muted)] mt-0.5">
              Textos oficiales del curso con audio y datos clave para preguntas.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {readings.map((reading) => (
              <article
                key={reading.id}
                className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-lg font-semibold text-[var(--text-ink)] leading-snug">
                      {reading.title}
                    </h3>
                    <AudioButton
                      text={reading.paragraphs.join(' ')}
                      trackId={`reading-${reading.id}`}
                      size="sm"
                    />
                  </div>
                  <div className="space-y-2.5 text-[15px] text-[var(--text-muted)] leading-relaxed max-w-prose">
                    {reading.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5">
                  <span className="text-sm font-semibold text-[var(--text-ink)]">Datos clave</span>
                  <ul className="text-sm text-[var(--text-muted)] space-y-1">
                    {reading.keyFacts.map((fact, idx) => (
                      <li key={idx}>— {fact}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function PenfriendCard({ entry }: { entry: PenfriendEntry }) {
  const { model, unitId } = entry;
  return (
    <div
      data-study-anchor={`penfriend-model-${unitId}`}
      className="scroll-mt-20 md:scroll-mt-24 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-sm text-[var(--text-subtle)]">Writing — Modelo de Clase</span>
          <h3 className="font-serif text-lg font-semibold text-[var(--text-ink)]">{model.subject}</h3>
        </div>
        <AudioButton
          text={`${model.salutation} ${model.paragraphs.join(' ')}`}
          trackId={`penfriend-audio-${unitId}`}
          size="sm"
        />
      </div>
      <p className="text-base font-medium text-[var(--text-ink)]">{model.salutation}</p>
      {model.paragraphs.map((p, idx) => (
        <p key={idx} className="text-[15px] text-[var(--text-muted)] leading-relaxed">
          {p}
        </p>
      ))}
    </div>
  );
}

function renderFormattedNote(text: string) {
  const parts = text.split(/(\/[^/\s]+\/)/g);
  return parts.map((part, idx) =>
    part.startsWith('/') && part.endsWith('/') && part.length > 2 ? (
      <span key={idx} className="whitespace-nowrap font-mono text-[13px] text-[var(--text-ink)]">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

interface AlphabetAndVocabProps {
  alphabet: AlphabetEntry[];
  symbols: SymbolEntry[];
  vocabulary: VocabItem[];
}

const ALL_CATEGORIES = 'Todas';

const AlphabetTile = memo(function AlphabetTile({ entry }: { entry: AlphabetEntry }) {
  const trackId = `alpha-${entry.letter}`;
  const isPlaying = useAudioPlaying(trackId);
  return (
    <button
      type="button"
      onClick={() => toggleAudio(entry.letter, { id: trackId, rate: 0.85 })}
      aria-pressed={isPlaying}
      aria-label={`Letra ${entry.letter}, se pronuncia ${entry.pronunciation}`}
      className={`min-h-[68px] rounded-xl p-2 flex flex-col items-center justify-center text-center border transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
        isPlaying
          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)]'
      }`}
    >
      <span
        className={`font-serif text-2xl font-semibold leading-none ${
          isPlaying ? 'text-[var(--accent-teal)]' : 'text-[var(--text-ink)]'
        }`}
      >
        {entry.letter}
      </span>
      <span className="text-xs font-mono text-[var(--text-muted)] mt-1.5 leading-tight">
        {entry.pronunciation.split(' ')[0]}
      </span>
    </button>
  );
});

const SymbolTile = memo(function SymbolTile({ sym }: { sym: SymbolEntry }) {
  const trackId = `sym-${sym.symbol}`;
  const isPlaying = useAudioPlaying(trackId);
  return (
    <button
      type="button"
      onClick={() => toggleAudio(sym.en.split(' / ')[0], { id: trackId })}
      aria-pressed={isPlaying}
      className={`min-h-[56px] p-3 rounded-xl border text-left transition-colors flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
        isPlaying
          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
          : 'bg-[var(--bg-paper)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)]'
      }`}
    >
      <span className="font-mono text-2xl font-semibold text-[var(--accent-teal)] w-7 text-center shrink-0">
        {sym.symbol}
      </span>
      <span className="min-w-0">
        <span className="block text-base font-semibold text-[var(--text-ink)] leading-snug">{sym.en}</span>
        <span className="block text-sm text-[var(--text-muted)] leading-snug">{sym.es}</span>
      </span>
    </button>
  );
});

const VocabTile = memo(function VocabTile({ item }: { item: VocabItem }) {
  const trackId = `vocab-${item.category}-${item.en}`;
  const isPlaying = useAudioPlaying(trackId);
  return (
    <button
      type="button"
      onClick={() => toggleAudio(cleanSpeechForm(item.en), { id: trackId })}
      aria-pressed={isPlaying}
      className={`min-h-[64px] rounded-2xl p-3.5 text-left border flex items-center justify-between gap-3 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
        isPlaying
          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)]'
      }`}
    >
      <span className="min-w-0">
        <span className="flex items-baseline gap-x-2 gap-y-0.5 flex-wrap">
          <span className="text-lg font-semibold text-[var(--text-ink)]">{item.en}</span>
          <span className="text-base text-[var(--accent-teal)] font-medium">{item.es}</span>
        </span>
        <span className="block text-sm text-[var(--text-muted)] mt-0.5 leading-snug">
          {item.note ? renderFormattedNote(`${item.category} — ${item.note}`) : item.category}
        </span>
      </span>
      <Volume2
        className={`w-5 h-5 shrink-0 ${isPlaying ? 'text-[var(--accent-teal)] audio-icon-live' : 'text-[var(--text-subtle)]'}`}
        strokeWidth={1.65}
        aria-hidden="true"
      />
    </button>
  );
});

export function AlphabetAndVocabSection({
  alphabet,
  symbols,
  vocabulary,
}: AlphabetAndVocabProps) {
  const categories = useMemo(
    () => [ALL_CATEGORIES, ...Array.from(new Set(vocabulary.map((v) => v.category)))],
    [vocabulary]
  );

  // Por defecto: la primera categoría de los datos (no un nombre fijo en la UI).
  const [vocabCat, setVocabCat] = useState<string | null>(null);
  const effectiveCat =
    vocabCat !== null && categories.includes(vocabCat) ? vocabCat : (categories[1] ?? ALL_CATEGORIES);

  const filteredVocab = useMemo(
    () =>
      effectiveCat === ALL_CATEGORIES
        ? vocabulary
        : vocabulary.filter((item) => item.category === effectiveCat),
    [vocabulary, effectiveCat]
  );

  return (
    <div className="space-y-10">
      {(alphabet.length > 0 || symbols.length > 0) && (
        <section
          data-study-anchor="alphabet-section"
          aria-labelledby="alphabet-heading"
          className="scroll-mt-20 md:scroll-mt-24 space-y-4"
        >
          <div>
            <h2 id="alphabet-heading" className="font-serif text-2xl sm:text-[28px] font-semibold text-[var(--text-ink)]">
              Abecedario, Deletreo y Símbolos
            </h2>
            <p className="text-base text-[var(--text-muted)] mt-0.5">
              Toca cualquier letra o símbolo de correo para escuchar su pronunciación en inglés.
            </p>
          </div>

          {alphabet.length > 0 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-13 gap-2">
              {alphabet.map((entry) => (
                <AlphabetTile key={entry.letter} entry={entry} />
              ))}
            </div>
          )}

          {symbols.length > 0 && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 space-y-3">
              <h3 className="font-serif text-base font-semibold text-[var(--text-ink)]">
                Símbolos útiles (correos y escritura)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {symbols.map((sym) => (
                  <SymbolTile key={sym.symbol} sym={sym} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {vocabulary.length > 0 && (
        <section
          data-study-anchor="vocab-section"
          aria-labelledby="vocab-heading"
          className="scroll-mt-20 md:scroll-mt-24 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 id="vocab-heading" className="font-serif text-2xl sm:text-[28px] font-semibold text-[var(--text-ink)]">
                Vocabulario Clave A1
              </h2>
              <p className="text-base text-[var(--text-muted)] mt-0.5">
                {categories.filter((c) => c !== ALL_CATEGORIES).join(', ')}.
              </p>
            </div>
            <span className="text-sm font-mono tabular-nums text-[var(--text-muted)]">
              {filteredVocab.length} términos
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar vocabulario por categoría">
            {categories.map((cat) => {
              const active = effectiveCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setVocabCat(cat)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-base font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    active
                      ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredVocab.map((item) => (
              <VocabTile key={`${item.category}-${item.en}`} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
