import { useMemo, useState } from 'react';
import { BookOpen, Grid3X3, ListFilter, Type } from 'lucide-react';
import { UnitFilter } from '../data/types';
import { UNITS, getUnitsForFilter } from '../data/units';
import { AlphabetAndVocabSection, GrammarCards } from './GrammarCards';
import { PronounMatrix } from './PronounMatrix';
import { VerbLookup } from './VerbLookup';

type TallerSubView = 'verbs' | 'pronouns' | 'rules' | 'vocab';

interface TallerViewProps {
  unitFilter: UnitFilter;
  onChangeUnitFilter: (unit: UnitFilter) => void;
  gappedAnswers: Record<number, string>;
  onUpdateGappedAnswer: (gap: number, letter: string) => void;
  onResetGappedAnswers: () => void;
}

export function TallerView({
  unitFilter,
  onChangeUnitFilter,
  gappedAnswers,
  onUpdateGappedAnswer,
  onResetGappedAnswers,
}: TallerViewProps) {
  const [subView, setSubView] = useState<TallerSubView>('verbs');

  const activeUnits = useMemo(() => getUnitsForFilter(unitFilter), [unitFilter]);

  const verbs = useMemo(
    () => activeUnits.flatMap((u) => u.verbs ?? []),
    [activeUnits]
  );

  const pronounData = useMemo(() => {
    const unitWithMatrix = activeUnits.find((u) => u.pronounMatrix);
    return unitWithMatrix?.pronounMatrix ?? null;
  }, [activeUnits]);

  const grammarCards = useMemo(
    () => activeUnits.flatMap((u) => u.cheatSheet),
    [activeUnits]
  );

  const readings = useMemo(
    () => activeUnits.flatMap((u) => u.readings ?? []),
    [activeUnits]
  );

  const gappedReadings = useMemo(
    () => activeUnits.flatMap((u) => (u.gappedReading ? [u.gappedReading] : [])),
    [activeUnits]
  );

  const penfriendModels = useMemo(
    () => activeUnits.flatMap((u) => (u.penfriendModel ? [u.penfriendModel] : [])),
    [activeUnits]
  );

  const vocabulary = useMemo(
    () => activeUnits.flatMap((u) => u.vocabulary ?? []),
    [activeUnits]
  );

  const alphabet = useMemo(
    () => activeUnits.flatMap((u) => u.alphabet ?? []),
    [activeUnits]
  );

  const symbols = useMemo(
    () => activeUnits.flatMap((u) => u.symbols ?? []),
    [activeUnits]
  );

  const tabs: Array<{
    id: TallerSubView;
    label: string;
    shortLabel?: string;
    icon: typeof ListFilter;
    visible: boolean;
  }> = [
    {
      id: 'verbs',
      label: `Verbos (${verbs.length})`,
      icon: ListFilter,
      visible: verbs.length > 0,
    },
    {
      id: 'pronouns',
      label: 'Pronombres',
      icon: Grid3X3,
      visible: Boolean(pronounData),
    },
    {
      id: 'rules',
      label: 'Reglas y Lecturas',
      shortLabel: 'Reglas',
      icon: BookOpen,
      visible: grammarCards.length > 0 || readings.length > 0 || gappedReadings.length > 0,
    },
    {
      id: 'vocab',
      label: alphabet.length > 0 ? 'Abecedario y Vocab.' : 'Vocabulario',
      shortLabel: 'Vocab.',
      icon: Type,
      visible: vocabulary.length > 0 || alphabet.length > 0,
    },
  ];

  const visibleTabs = tabs.filter((t) => t.visible);
  const effectiveSubView = visibleTabs.some((t) => t.id === subView)
    ? subView
    : visibleTabs[0]?.id ?? 'rules';

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Compact Header + Inline Unit Selector (Level 1) */}
      <div className="flex items-center justify-between gap-2 sm:items-end sm:gap-4">
        <div className="space-y-0.5 sm:space-y-1 min-w-0">
          <h1 className="font-serif text-[28px] sm:text-3xl font-semibold text-[var(--text-ink)]">
            Curso A1
          </h1>
          <p className="hidden sm:block text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
            {unitFilter === 'all'
              ? 'Consulta rápida: verbos, pronombres, gramática y lecturas.'
              : UNITS.find((u) => u.id === unitFilter)?.subtitle}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-full self-start sm:self-auto overflow-x-auto max-w-full no-scrollbar"
          role="tablist"
          aria-label="Filtrar por unidad del curso"
        >
          <button
            type="button"
            role="tab"
            aria-selected={unitFilter === 'all'}
            onClick={() => onChangeUnitFilter('all')}
            className={`min-h-[40px] sm:min-h-[34px] min-w-[44px] inline-flex items-center justify-center px-3 sm:px-3.5 py-1 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              unitFilter === 'all'
                ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] border border-[var(--border-hairline)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] border border-transparent'
            }`}
          >
            Todas
          </button>
          {UNITS.map((unit, idx) => {
            const active = unitFilter === unit.id;
            return (
              <button
                key={unit.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeUnitFilter(unit.id)}
                className={`min-h-[40px] sm:min-h-[34px] min-w-[44px] inline-flex items-center justify-center px-3 sm:px-3.5 py-1 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] border border-transparent'
                }`}
              >
                <span className="sm:hidden">U{idx + 1}</span>
                <span className="hidden sm:inline">{unit.code}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Section Tabs with Bottom Hairline (Level 2) */}
      <div className="relative">
        <nav
          aria-label="Secciones del curso"
          className="flex items-center gap-3.5 sm:gap-7 pr-8 sm:pr-0 border-b border-[var(--border-hairline)] overflow-x-auto no-scrollbar"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = effectiveSubView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative min-h-[44px] py-2.5 text-[15px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                  active
                    ? 'text-[var(--accent-teal)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2 : 1.65} aria-hidden="true" />
                {tab.shortLabel ? (
                  <>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </>
                ) : (
                  <span>{tab.label}</span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-px h-[2px] bg-[var(--accent-teal)]"
                  />
                )}
              </button>
            );
          })}
        </nav>
        <div
          aria-hidden="true"
          className="pointer-events-none sm:hidden absolute right-0 top-0 bottom-px w-8 bg-gradient-to-l from-[var(--bg-paper)] to-transparent"
        />
      </div>

      {/* Active Workspace Tool */}
      <div>
        {effectiveSubView === 'verbs' && <VerbLookup verbs={verbs} />}
        {effectiveSubView === 'pronouns' && pronounData && (
          <PronounMatrix columns={pronounData.columns} rows={pronounData.rows} />
        )}
        {effectiveSubView === 'rules' && (
          <GrammarCards
            cards={grammarCards}
            readings={readings}
            gappedReadings={gappedReadings}
            penfriendModels={penfriendModels}
            gappedAnswers={gappedAnswers}
            onUpdateGappedAnswer={onUpdateGappedAnswer}
            onResetGappedAnswers={onResetGappedAnswers}
          />
        )}
        {effectiveSubView === 'vocab' && (
          <AlphabetAndVocabSection
            alphabet={alphabet}
            symbols={symbols}
            vocabulary={vocabulary}
          />
        )}
      </div>
    </div>
  );
}
