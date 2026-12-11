import { useMemo } from 'react';
import { BookOpen, Grid3X3, ListFilter, Type } from 'lucide-react';
import { StudyNavTarget, StudySubView } from '../data/studyNav';
import { UnitFilter } from '../data/types';
import { getUnitById, getUnitsForFilter } from '../data/units';
import { AlphabetAndVocabSection, GrammarCards, PenfriendEntry } from './GrammarCards';
import { PronounMatrix } from './PronounMatrix';
import { StudySidebar } from './StudySidebar';
import { UnitScopeSwitch } from './UnitScopeSwitch';
import { VerbLookup } from './VerbLookup';

interface TallerViewProps {
  unitFilter: UnitFilter;
  onChangeUnitFilter: (unit: UnitFilter) => void;
  subView: StudySubView;
  onChangeSubView: (view: StudySubView) => void;
  openCardIds: Record<string, boolean>;
  onToggleCard: (id: string) => void;
  activeTopicId: string | null;
  onSelectTarget: (target: StudyNavTarget) => void;
  showSidebar: boolean;
  gappedAnswers: Record<number, string>;
  onUpdateGappedAnswer: (gap: number, letter: string) => void;
  onResetGappedAnswers: () => void;
}

export function TallerView({
  unitFilter,
  onChangeUnitFilter,
  subView,
  onChangeSubView,
  openCardIds,
  onToggleCard,
  activeTopicId,
  onSelectTarget,
  showSidebar,
  gappedAnswers,
  onUpdateGappedAnswer,
  onResetGappedAnswers,
}: TallerViewProps) {
  const content = useMemo(() => {
    const units = getUnitsForFilter(unitFilter);
    const matrixUnit = units.find((u) => u.pronounMatrix);
    return {
      verbs: units.flatMap((u) => u.verbs ?? []),
      pronounMatrix: matrixUnit?.pronounMatrix ?? null,
      grammarCards: units.flatMap((u) => u.cheatSheet),
      readings: units.flatMap((u) => u.readings ?? []),
      gappedReadings: units.flatMap((u) => (u.gappedReading ? [u.gappedReading] : [])),
      penfriends: units.flatMap((u): PenfriendEntry[] =>
        u.penfriendModel ? [{ unitId: u.id, model: u.penfriendModel }] : []
      ),
      vocabulary: units.flatMap((u) => u.vocabulary ?? []),
      alphabet: units.flatMap((u) => u.alphabet ?? []),
      symbols: units.flatMap((u) => u.symbols ?? []),
    };
  }, [unitFilter]);

  const tabs: Array<{
    id: StudySubView;
    label: string;
    shortLabel: string;
    icon: typeof ListFilter;
    visible: boolean;
  }> = [
    {
      id: 'verbs',
      label: `Verbos (${content.verbs.length})`,
      shortLabel: 'Verbos',
      icon: ListFilter,
      visible: content.verbs.length > 0,
    },
    {
      id: 'pronouns',
      label: 'Pronombres',
      shortLabel: 'Pronombres',
      icon: Grid3X3,
      visible: Boolean(content.pronounMatrix),
    },
    {
      id: 'rules',
      label: 'Reglas y Lecturas',
      shortLabel: 'Reglas',
      icon: BookOpen,
      visible:
        content.grammarCards.length > 0 ||
        content.readings.length > 0 ||
        content.gappedReadings.length > 0,
    },
    {
      id: 'vocab',
      label: content.alphabet.length > 0 ? 'Abecedario y Vocab.' : 'Vocabulario',
      shortLabel: 'Vocab.',
      icon: Type,
      visible: content.vocabulary.length > 0 || content.alphabet.length > 0,
    },
  ];

  const visibleTabs = tabs.filter((t) => t.visible);
  const effectiveSubView = visibleTabs.some((t) => t.id === subView)
    ? subView
    : (visibleTabs[0]?.id ?? 'rules');

  const subtitle =
    unitFilter === 'all'
      ? 'Consulta rápida: verbos, pronombres, gramática y lecturas.'
      : getUnitById(unitFilter)?.subtitle;

  return (
    <div className="lg:flex lg:items-start lg:gap-7">
      {showSidebar && (
        <StudySidebar
          unitFilter={unitFilter}
          activeSubView={effectiveSubView}
          activeTopicId={activeTopicId}
          onSelectTarget={onSelectTarget}
        />
      )}

      <div className="min-w-0 flex-1 space-y-3 sm:space-y-6">
        {/* Encabezado + selector de unidad */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <h1 className="font-serif text-[28px] sm:text-3xl font-semibold text-[var(--text-ink)]">
              Curso A1
            </h1>
            {subtitle && (
              <p className="hidden sm:block text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          <UnitScopeSwitch
            className="self-start sm:self-auto"
            value={unitFilter}
            onChange={onChangeUnitFilter}
            allLabel="Todas"
            ariaLabel="Filtrar por unidad del curso"
          />
        </div>

        {/* Secciones: caben completas a 375px (sin iconos ni contadores en móvil) */}
        <nav
          aria-label="Secciones del curso"
          className="flex items-stretch gap-6 sm:gap-7 border-b border-[var(--border-hairline)] overflow-x-auto no-scrollbar"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = effectiveSubView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSubView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative min-h-[44px] px-0.5 py-2.5 text-[15px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-teal)] ${
                  active
                    ? 'text-[var(--accent-teal)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                <Icon
                  className="hidden sm:block w-4 h-4 shrink-0"
                  strokeWidth={active ? 2 : 1.65}
                  aria-hidden="true"
                />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--accent-teal)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div>
          {effectiveSubView === 'verbs' && (
            <div data-study-anchor="study-section-verbs" className="scroll-mt-20 md:scroll-mt-24">
              <VerbLookup verbs={content.verbs} />
            </div>
          )}
          {effectiveSubView === 'pronouns' && content.pronounMatrix && (
            <div data-study-anchor="study-section-pronouns" className="scroll-mt-20 md:scroll-mt-24">
              <PronounMatrix data={content.pronounMatrix} />
            </div>
          )}
          {effectiveSubView === 'rules' && (
            <GrammarCards
              cards={content.grammarCards}
              readings={content.readings}
              gappedReadings={content.gappedReadings}
              penfriends={content.penfriends}
              gappedAnswers={gappedAnswers}
              onUpdateGappedAnswer={onUpdateGappedAnswer}
              onResetGappedAnswers={onResetGappedAnswers}
              openIds={openCardIds}
              onToggleCard={onToggleCard}
            />
          )}
          {effectiveSubView === 'vocab' && (
            <AlphabetAndVocabSection
              alphabet={content.alphabet}
              symbols={content.symbols}
              vocabulary={content.vocabulary}
            />
          )}
        </div>
      </div>
    </div>
  );
}
