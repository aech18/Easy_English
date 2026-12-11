import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Layers } from 'lucide-react';
import { UnitFilter } from '../data/types';
import {
  ALL_COURSE_TARGET,
  STUDY_BRANCHES,
  StudyNavTarget,
  StudySubView,
  StudyTopicNode,
} from '../data/studyNav';

export interface StudyNavTreeProps {
  /** Si es `false`, nada se marca como ubicación actual (p. ej. estando en Práctica). */
  isStudyActive: boolean;
  unitFilter: UnitFilter;
  activeSubView: StudySubView;
  activeTopicId: string | null;
  onSelectTarget: (target: StudyNavTarget) => void;
}

const UNIT_EXPANDED_DEFAULT = true;

export function StudyNavTree({
  isStudyActive,
  unitFilter,
  activeSubView,
  activeTopicId,
  onSelectTarget,
}: StudyNavTreeProps) {
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !(prev[unitId] ?? UNIT_EXPANDED_DEFAULT) }));
  };

  const isTopicActive = (topic: StudyTopicNode): boolean => {
    if (!isStudyActive) return false;
    if (activeTopicId !== null) return activeTopicId === topic.id;
    return Boolean(
      topic.isSectionRoot && unitFilter === topic.unitId && activeSubView === topic.targetSubView
    );
  };

  const isAllActive =
    isStudyActive && (activeTopicId === 'all' || (activeTopicId === null && unitFilter === 'all'));

  return (
    <nav aria-label="Índice de unidades y temas" className="space-y-3">
      <button
        type="button"
        onClick={() => onSelectTarget(ALL_COURSE_TARGET)}
        aria-current={isAllActive ? 'location' : undefined}
        className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-left text-sm flex items-center gap-2 border transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
          isAllActive
            ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal-border)] text-[var(--accent-teal)] font-semibold'
            : 'bg-[var(--bg-paper)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]'
        }`}
      >
        <Layers className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Todo el curso</span>
      </button>

      <div className="space-y-2.5">
        {STUDY_BRANCHES.map(({ unit, topics }) => {
          const isOpen = expandedUnits[unit.id] ?? UNIT_EXPANDED_DEFAULT;
          const isUnitSelected =
            isStudyActive && unitFilter === unit.id && activeTopicId === `unit:${unit.id}`;
          const listId = `study-nav-topics-${unit.id}`;

          return (
            <div key={unit.id} className="space-y-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectTarget({ id: `unit:${unit.id}`, unitId: unit.id })}
                  aria-current={isUnitSelected ? 'location' : undefined}
                  className={`flex-1 min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    isUnitSelected
                      ? 'bg-[var(--accent-teal-soft)]'
                      : 'hover:bg-[var(--bg-inset)]'
                  }`}
                >
                  <span className="block font-mono text-xs lg:text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-teal)]">
                    {unit.code}
                  </span>
                  <span className="block text-lg lg:text-sm font-semibold leading-snug text-[var(--text-ink)]">
                    {unit.shortTitle}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleUnit(unit.id)}
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  aria-label={`${isOpen ? 'Contraer' : 'Expandir'} temas de ${unit.code}`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-inset)] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${isOpen ? '' : '-rotate-90'}`}
                    strokeWidth={1.65}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {isOpen && (
                <ul id={listId} className="space-y-0.5 pl-2 border-l border-[var(--border-hairline)] ml-2.5">
                  {topics.map((topic) => {
                    const active = isTopicActive(topic);
                    return (
                      <li key={topic.id}>
                        <button
                          type="button"
                          onClick={() => onSelectTarget(topic)}
                          aria-current={active ? 'location' : undefined}
                          className={`w-full min-h-[44px] lg:min-h-[40px] pl-3 pr-2.5 py-2 rounded-r-lg text-left text-base lg:text-[13px] leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                            active
                              ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] font-medium border-l-2 border-[var(--accent-teal)] -ml-px'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-inset)]'
                          }`}
                        >
                          {topic.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

type StudySidebarProps = Omit<StudyNavTreeProps, 'isStudyActive'>;

/** Índice lateral fijo de escritorio (solo en Estudio, colapsable desde el menú del header). */
export function StudySidebar(props: StudySidebarProps) {
  const asideRef = useRef<HTMLElement>(null);

  // Mantiene visible el tema activo dentro del índice (sin mover la página).
  useEffect(() => {
    const aside = asideRef.current;
    const active = aside?.querySelector<HTMLElement>('li [aria-current="location"]');
    if (!aside || !active) return;
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (top < aside.scrollTop || bottom > aside.scrollTop + aside.clientHeight) {
      aside.scrollTo({ top: Math.max(0, top - aside.clientHeight / 3), behavior: 'smooth' });
    }
  }, [props.activeTopicId, props.unitFilter, props.activeSubView]);

  return (
    <aside
      ref={asideRef}
      id="study-sidebar"
      aria-label="Índice del curso"
      className="hidden lg:block w-64 shrink-0 sticky top-20 max-h-[calc(100dvh-6.5rem)] overflow-y-auto overscroll-contain bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-3.5"
    >
      <div className="px-1 pb-2.5 mb-2.5 border-b border-[var(--border-hairline)]">
        <span className="font-serif text-sm font-semibold text-[var(--text-ink)]">
          Índice del curso
        </span>
      </div>
      <StudyNavTree isStudyActive {...props} />
    </aside>
  );
}
