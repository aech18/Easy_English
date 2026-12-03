import { useEffect, useState } from 'react';
import { PronounColumnKey, PronounColumnMeta, PronounRow } from '../data/types';
import { playAudio, subscribeAudio } from '../utils/audio';
import { AudioButton } from './AudioButton';

interface PronounMatrixProps {
  columns: PronounColumnMeta[];
  rows: PronounRow[];
}

export function PronounMatrix({ columns, rows }: PronounMatrixProps) {
  const [selectedRowId, setSelectedRowId] = useState<string>(rows[0]?.id ?? '');
  const [selectedCol, setSelectedCol] = useState<PronounColumnKey>('possessivePron');
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);

  useEffect(() => {
    return subscribeAudio(setActiveAudioKey);
  }, []);

  if (rows.length === 0 || columns.length === 0) return null;

  const activeRow = rows.find((r) => r.id === selectedRowId) ?? rows[0];
  const activeColMeta = columns.find((c) => c.key === selectedCol) ?? columns[0];
  const activeCell = activeRow[selectedCol];

  const handleSelectCell = (rowId: string, colKey: PronounColumnKey) => {
    setSelectedRowId(rowId);
    setSelectedCol(colKey);
    const row = rows.find((r) => r.id === rowId);
    const cell = row?.[colKey];
    if (cell) {
      playAudio(cell.form, { id: `pron-${rowId}-${colKey}` });
    }
  };

  return (
    <section aria-label="Matriz interactiva de pronombres" className="space-y-4">
      {/* Compact Rule Note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[var(--text-muted)]">
        <span>Toca cualquier celda para escuchar la pronunciación y ver el ejemplo en contexto.</span>
        <span className="shrink-0">
          Regla clave: <strong className="text-[var(--text-ink)]">My phone</strong> (con objeto) vs.{' '}
          <strong className="text-[var(--accent-teal)]">Mine</strong> (sin objeto)
        </span>
      </div>

      {/* Live Contextual Inspector */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--text-ink)]">{activeRow.label}</span>
            <span aria-hidden="true">/</span>
            <span>{activeRow.spanishLabel}</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[var(--accent-teal)]">{activeColMeta.label}</span>
          </div>

          {activeCell ? (
            <>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text-ink)]">
                  {activeCell.form}
                </span>
                <span className="text-sm sm:text-base text-[var(--text-ink)] font-medium">
                  &ldquo;{activeCell.sentence}&rdquo;
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose">
                {activeCell.translation} — {activeColMeta.positionRule}
              </p>
            </>
          ) : (
            <>
              <div className="font-serif text-xl font-semibold text-[var(--text-ink)]">
                No aplica (—)
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose">
                En inglés, &ldquo;It&rdquo; no tiene pronombre posesivo independiente. Usa el adjetivo posesivo &ldquo;its&rdquo; acompañado del sustantivo.
              </p>
            </>
          )}
        </div>

        {activeCell && (
          <div className="flex items-center gap-2 shrink-0">
            <AudioButton
              text={activeCell.sentence}
              label="Escuchar oración"
              trackId={`sentence-${activeRow.id}-${selectedCol}`}
              size="md"
              variant="solid"
            />
          </div>
        )}
      </div>

      {/* Mobile Person Selector + 5-Form Tactile Grid (Zero Truncation) */}
      <div className="md:hidden space-y-3">
        <div className="relative">
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-6 no-scrollbar"
            role="tablist"
            aria-label="Seleccionar persona gramatical"
          >
            {rows.map((row) => {
              const active = row.id === selectedRowId;
              return (
                <button
                  key={row.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectCell(row.id, selectedCol)}
                  className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    active
                      ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)]'
                  }`}
                >
                  {row.label}
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-1 w-7 bg-gradient-to-l from-[var(--bg-paper)] to-transparent"
          />
        </div>

        <div className="grid grid-cols-1 gap-2">
          {columns.map((col) => {
            const cell = activeRow[col.key];
            const isSelected = selectedCol === col.key;
            const isPlaying = activeAudioKey === `pron-${activeRow.id}-${col.key}`;
            return (
              <button
                key={col.key}
                type="button"
                onClick={() => handleSelectCell(activeRow.id, col.key)}
                className={`min-h-[60px] w-full text-left p-3.5 rounded-2xl border transition-colors flex flex-col items-start gap-1 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                  isSelected
                    ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--text-ink)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] active:bg-[var(--bg-paper)]'
                }`}
              >
                <div className="w-full flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-muted)]">{col.label}</span>
                  <span
                    className={`font-serif text-lg font-semibold ${
                      isPlaying || isSelected ? 'text-[var(--accent-teal)]' : 'text-[var(--text-ink)]'
                    }`}
                  >
                    {cell ? cell.form : '—'}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)] leading-snug">
                  {cell ? cell.sentence : 'Sin forma independiente'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Full Interactive Matrix (Optical Alignment via table-fixed) */}
      <div className="hidden md:block bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <colgroup>
              <col className="w-[164px]" />
              {columns.map((col) => (
                <col key={col.key} />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-[var(--bg-paper)] border-b border-[var(--border-hairline)] text-xs font-medium text-[var(--text-muted)]">
                <th className="py-3.5 pl-5 pr-3">Persona</th>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3.5 px-[18px] ${
                      selectedCol === col.key ? 'text-[var(--accent-teal)] font-semibold' : ''
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
              {rows.map((row) => {
                const isRowActive = row.id === selectedRowId;
                return (
                  <tr
                    key={row.id}
                    className={isRowActive ? 'bg-[var(--bg-paper)]' : 'hover:bg-[var(--bg-paper)]'}
                  >
                    <td className="py-2.5 pl-5 pr-3 align-middle">
                      <span className="font-semibold text-[var(--text-ink)]">{row.label}</span>
                      <span className="block text-xs text-[var(--text-subtle)]">{row.spanishLabel}</span>
                    </td>
                    {columns.map((col) => {
                      const cell = row[col.key];
                      const isCellActive = isRowActive && selectedCol === col.key;
                      const isColActive = selectedCol === col.key;
                      const isPlaying = activeAudioKey === `pron-${row.id}-${col.key}`;
                      return (
                        <td
                          key={col.key}
                          className={`p-1.5 align-middle ${
                            isColActive && !isRowActive ? 'bg-[var(--bg-paper)]' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectCell(row.id, col.key)}
                            className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-left font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                              isCellActive
                                ? 'bg-[var(--accent-teal-solid)] text-white'
                                : isPlaying
                                  ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                                  : cell
                                    ? 'text-[var(--text-ink)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--accent-teal)]'
                                    : 'text-[var(--text-subtle)] hover:bg-[var(--bg-inset)]'
                            }`}
                          >
                            {cell ? cell.form : '—'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reference Legend Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {columns.map((col) => {
          const active = selectedCol === col.key;
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => setSelectedCol(col.key)}
              className={`text-left p-3.5 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                active
                  ? 'bg-[var(--bg-surface)] border-[var(--accent-teal)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--text-subtle)]'
              }`}
            >
              <span
                className={`block text-xs font-semibold ${
                  active ? 'text-[var(--accent-teal)]' : 'text-[var(--text-ink)]'
                }`}
              >
                {col.label}
              </span>
              <span className="block text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                {col.positionRule}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
