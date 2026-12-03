import { useEffect, useMemo, useState } from 'react';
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
import { playAudio, subscribeAudio } from '../utils/audio';
import { AudioButton } from './AudioButton';

interface GrammarCardsProps {
  cards: GrammarCardData[];
  readings: ReadingPassage[];
  gappedReadings: GappedReadingData[];
  penfriendModels: PenfriendModel[];
  gappedAnswers: Record<number, string>;
  onUpdateGappedAnswer: (gap: number, letter: string) => void;
  onResetGappedAnswers: () => void;
}

export function GrammarCards({
  cards,
  readings,
  gappedReadings,
  penfriendModels,
  gappedAnswers,
  onUpdateGappedAnswer,
  onResetGappedAnswers,
}: GrammarCardsProps) {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    'u1-to-be': true,
    'u2-past-simple-structures': true,
  });

  const [checkedGaps, setCheckedGaps] = useState(false);

  const toggleCard = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filledCount = Object.keys(gappedAnswers).filter((k) => Boolean(gappedAnswers[Number(k)])).length;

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
        className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden"
      >
        <button
          type="button"
          onClick={() => toggleCard(card.id)}
          aria-expanded={isOpen}
          className="w-full min-h-[68px] p-4 sm:p-5 text-left flex items-start justify-between gap-4 hover:bg-[var(--bg-paper)] transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-teal)]"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-mono font-semibold tracking-tight text-[var(--accent-teal)]">
                {card.number}.
              </span>
              <span>{unitLabel}</span>
            </div>
            <h3 className="font-serif text-base sm:text-lg font-semibold text-[var(--text-ink)] leading-snug">
              {card.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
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
                <h4 className="text-sm font-semibold text-[var(--text-ink)]">
                  {block.heading}
                </h4>

                {block.body && (
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                    {block.body}
                  </p>
                )}

                {block.callout && (
                  <div className="p-3.5 rounded-r-xl border-l-[3px] border-[var(--accent-ochre)] bg-[var(--accent-ochre-soft)] text-xs sm:text-sm text-[var(--text-ink)] leading-relaxed">
                    {block.callout}
                  </div>
                )}

                {block.table && (
                  <>
                    {block.table.headers.length >= 4 && (
                      <div className="sm:hidden divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl overflow-hidden bg-[var(--bg-paper)]">
                        {block.table.rows.map((row, rIdx) => (
                          <div key={rIdx} className="p-3 space-y-1.5">
                            <div className="text-sm font-semibold text-[var(--text-ink)]">
                              {row[0]}
                            </div>
                            <div className="space-y-1">
                              {row.slice(1).map((cell, cIdx) => (
                                <div key={cIdx} className="text-xs leading-relaxed">
                                  <span className="text-[11px] font-medium text-[var(--text-subtle)]">
                                    {block.table!.headers[cIdx + 1]}:{' '}
                                  </span>
                                  <span className="text-[var(--text-ink)]">{cell}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div
                      className={`${
                        block.table.headers.length >= 4 ? 'hidden sm:block ' : ''
                      }overflow-x-auto border border-[var(--border-hairline)] rounded-xl`}
                    >
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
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
                                  {cell}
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
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed list-disc pl-4 max-w-prose">
                    {block.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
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
                          <p className="text-sm font-medium text-[var(--text-ink)]">{ex.en}</p>
                          {ex.es && <p className="text-xs text-[var(--text-muted)] mt-0.5">{ex.es}</p>}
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
            <h2 id="grammar-rules-heading" className="font-serif text-xl sm:text-2xl font-semibold text-[var(--text-ink)]">
              Reglas Rápidas de Gramática
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-subtle)]">
              {cards.length} fichas
            </span>
          </div>

          {/* Mobile Single Stack (Preserves sequential order) */}
          <div className="lg:hidden space-y-4">
            {cards.map(renderCard)}
          </div>

          {/* Desktop Dual Independent Vertical Stacks + Full-Width Dense Reference Cards */}
          <div className="hidden lg:block space-y-4">
            {compactCards.length > 0 && (
              <div className="grid lg:grid-cols-2 gap-4 items-start">
                <div className="space-y-4">{leftCards.map(renderCard)}</div>
                <div className="space-y-4">{rightCards.map(renderCard)}</div>
              </div>
            )}
            {wideCards.length > 0 && <div className="space-y-4">{wideCards.map(renderCard)}</div>}
          </div>
        </section>
      )}

      {/* Interactive Gapped Reading + Writing Model */}
      {gappedReadings.map((gapped, gIdx) => {
        const penfriend = penfriendModels[gIdx];
        const totalGaps = Object.keys(gapped.answers).length;
        return (
          <section key={gapped.id} aria-labelledby={`gapped-heading-${gapped.id}`} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2
                  id={`gapped-heading-${gapped.id}`}
                  className="font-serif text-xl sm:text-2xl font-semibold text-[var(--text-ink)]"
                >
                  Lectura con Huecos — {gapped.title}
                </h2>
                <p className="text-sm text-[var(--text-muted)] mt-0.5">
                  Elige la oración (A–G) que encaja en cada hueco por cohesión léxica.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCheckedGaps(true)}
                  disabled={filledCount === 0}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)] hover:bg-[var(--btn-ink-hover)] disabled:opacity-40 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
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
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={1.65} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-4">
                {gapped.paragraphs.map((p, pIdx) => (
                  <p key={pIdx} className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-ink)] max-w-prose">
                    {p.segments.map((seg, sIdx) => {
                      if (typeof seg === 'string') return <span key={sIdx}>{seg}</span>;
                      const gapNum = seg.gapNumber;
                      const chosen = gappedAnswers[gapNum] || '';
                      const expected = gapped.answers[gapNum];
                      const isCorrect = checkedGaps && chosen === expected.letter;
                      const isWrong = checkedGaps && chosen !== '' && chosen !== expected.letter;

                      return (
                        <span key={sIdx} className="inline-flex items-center gap-1 mx-1 align-middle">
                          <label htmlFor={`gap-select-${gapNum}`} className="sr-only">
                            Hueco {gapNum}
                          </label>
                          <select
                            id={`gap-select-${gapNum}`}
                            value={chosen}
                            onChange={(e) => {
                              onUpdateGappedAnswer(gapNum, e.target.value);
                              setCheckedGaps(false);
                            }}
                            className={`min-h-[34px] px-2 py-1 rounded-lg border font-mono text-xs font-semibold outline-none transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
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
                            <Check className="w-3.5 h-3.5 text-[var(--accent-teal)]" strokeWidth={2} aria-label="Correcto" />
                          )}
                          {isWrong && (
                            <X className="w-3.5 h-3.5 text-[var(--accent-danger)]" strokeWidth={2} aria-label="Incorrecto" />
                          )}
                        </span>
                      );
                    })}
                  </p>
                ))}

                {checkedGaps && (
                  <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2">
                    <h4 className="text-xs font-semibold text-[var(--text-ink)]">
                      Clave de cohesión léxica (Distractores: {gapped.distractors.join(' y ')})
                    </h4>
                    <ul className="space-y-1 text-xs text-[var(--text-muted)]">
                      {Object.keys(gapped.answers)
                        .map(Number)
                        .sort((a, b) => a - b)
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
                <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
                  <h3 className="font-serif text-base font-semibold text-[var(--text-ink)]">Opciones (A–G)</h3>
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {gapped.options.map((opt) => (
                      <div key={opt.letter} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3">
                        <span className="font-mono text-xs font-semibold text-[var(--accent-teal)] mt-0.5 shrink-0">
                          {opt.letter}.
                        </span>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">{opt.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {penfriend && (
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs text-[var(--text-subtle)]">Writing — Modelo de Clase</span>
                        <h3 className="font-serif text-base font-semibold text-[var(--text-ink)]">
                          {penfriend.subject}
                        </h3>
                      </div>
                      <AudioButton
                        text={`${penfriend.salutation} ${penfriend.paragraphs.join(' ')}`}
                        trackId="penfriend-audio"
                        size="sm"
                      />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-ink)]">{penfriend.salutation}</p>
                    {penfriend.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {/* Comprehension Readings */}
      {readings.length > 0 && (
        <section aria-labelledby="readings-heading" className="space-y-4">
          <div>
            <h2 id="readings-heading" className="font-serif text-xl sm:text-2xl font-semibold text-[var(--text-ink)]">
              Lecturas de Comprensión
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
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
                    <h3 className="font-serif text-base font-semibold text-[var(--text-ink)] leading-snug">
                      {reading.title}
                    </h3>
                    <AudioButton
                      text={reading.paragraphs.join(' ')}
                      trackId={`reading-${reading.id}`}
                      size="sm"
                    />
                  </div>
                  <div className="space-y-2.5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                    {reading.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--text-ink)]">Datos clave</span>
                  <ul className="text-xs text-[var(--text-muted)] space-y-1">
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

function renderFormattedNote(text: string) {
  const parts = text.split(/(\/[^/\s]+\/)/g);
  return parts.map((part, idx) =>
    part.startsWith('/') && part.endsWith('/') && part.length > 2 ? (
      <span key={idx} className="whitespace-nowrap font-mono text-[11px] text-[var(--text-ink)]">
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

export function AlphabetAndVocabSection({
  alphabet,
  symbols,
  vocabulary,
}: AlphabetAndVocabProps) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(vocabulary.map((v) => v.category)));
    return ['Todas', ...unique] as Array<'Todas' | VocabItem['category']>;
  }, [vocabulary]);

  const [vocabCat, setVocabCat] = useState<'Todas' | VocabItem['category']>('Familia');
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);

  useEffect(() => {
    return subscribeAudio(setActiveAudioKey);
  }, []);

  const effectiveCat = categories.includes(vocabCat) ? vocabCat : 'Todas';

  const filteredVocab =
    effectiveCat === 'Todas'
      ? vocabulary
      : vocabulary.filter((item) => item.category === effectiveCat);

  return (
    <div className="space-y-10">
      {/* Alphabet & Symbols */}
      {(alphabet.length > 0 || symbols.length > 0) && (
        <section aria-labelledby="alphabet-heading" className="space-y-4">
          <div>
            <h2 id="alphabet-heading" className="font-serif text-xl sm:text-2xl font-semibold text-[var(--text-ink)]">
              Abecedario, Deletreo y Símbolos
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
              Toca cualquier letra o símbolo de correo para escuchar su pronunciación en inglés.
            </p>
          </div>

          {alphabet.length > 0 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-13 gap-2">
              {alphabet.map((entry) => {
                const isPlaying = activeAudioKey === `alpha-${entry.letter}`;
                return (
                  <button
                    key={entry.letter}
                    type="button"
                    onClick={() => playAudio(entry.letter, { id: `alpha-${entry.letter}`, rate: 0.85 })}
                    className={`min-h-[60px] rounded-xl p-2 flex flex-col items-center justify-center text-center border transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                      isPlaying
                        ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)]'
                    }`}
                  >
                    <span
                      className={`font-serif text-lg font-semibold leading-none ${
                        isPlaying ? 'text-[var(--accent-teal)]' : 'text-[var(--text-ink)]'
                      }`}
                    >
                      {entry.letter}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] mt-1.5 leading-tight">
                      {entry.pronunciation.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {symbols.length > 0 && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 space-y-3">
              <h3 className="font-serif text-sm font-semibold text-[var(--text-ink)]">
                Símbolos útiles (correos y escritura)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {symbols.map((sym) => {
                  const isPlaying = activeAudioKey === `sym-${sym.symbol}`;
                  return (
                    <button
                      key={sym.symbol}
                      type="button"
                      onClick={() => playAudio(sym.en.split(' / ')[0], { id: `sym-${sym.symbol}` })}
                      className={`min-h-[56px] p-3 rounded-xl border text-left transition-colors flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        isPlaying
                          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
                          : 'bg-[var(--bg-paper)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)]'
                      }`}
                    >
                      <span className="font-mono text-xl font-semibold text-[var(--accent-teal)] w-6 text-center shrink-0">
                        {sym.symbol}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-[var(--text-ink)] leading-snug">
                          {sym.en}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)] leading-snug">
                          {sym.es}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Vocabulary Explorer */}
      {vocabulary.length > 0 && (
        <section aria-labelledby="vocab-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 id="vocab-heading" className="font-serif text-xl sm:text-2xl font-semibold text-[var(--text-ink)]">
                Vocabulario Clave A1
              </h2>
              <p className="text-sm text-[var(--text-muted)] mt-0.5">
                {categories.filter((c) => c !== 'Todas').join(', ')}.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
              {filteredVocab.length} términos
            </span>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
          >
            {categories.map((cat) => {
              const active = effectiveCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setVocabCat(cat)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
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
            {filteredVocab.map((item, idx) => {
              const isPlaying = activeAudioKey === `vocab-${idx}`;
              return (
                <button
                  key={`${item.en}-${idx}`}
                  type="button"
                  onClick={() => playAudio(cleanSpeechForm(item.en), { id: `vocab-${idx}` })}
                  className={`min-h-[64px] rounded-2xl p-3.5 text-left border flex items-center justify-between gap-3 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    isPlaying
                      ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--accent-teal)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--text-ink)]">{item.en}</span>
                      <span className="text-xs text-[var(--accent-teal)] font-medium">{item.es}</span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                      {item.note ? renderFormattedNote(`${item.category} — ${item.note}`) : item.category}
                    </p>
                  </div>
                  <Volume2
                    className={`w-4 h-4 shrink-0 ${
                      isPlaying ? 'text-[var(--accent-teal)]' : 'text-[var(--text-subtle)]'
                    }`}
                    strokeWidth={1.65}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
