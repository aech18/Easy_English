import { RefObject, useEffect, useRef } from 'react';
import { BookOpen, Layers, Target, X } from 'lucide-react';
import { AppTab } from '../data/types';
import { OfflinePanel } from './OfflinePanel';
import { StudyNavTree, StudyNavTreeProps } from './StudySidebar';

export const APP_NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof BookOpen }> = [
  { id: 'taller', label: 'Estudio', icon: BookOpen },
  { id: 'practica', label: 'Práctica', icon: Target },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
];

interface AppMenuDrawerProps extends Omit<StudyNavTreeProps, 'isStudyActive'> {
  isOpen: boolean;
  activeTab: AppTab;
  onClose: () => void;
  onSelectTab: (tab: AppTab) => void;
  /** Botón que abrió el menú: recibe el foco al cerrar. */
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Menú global (3 rayas). Drawer izquierdo por encima de la barra inferior,
 * con cierre por Esc, botón X o clic en el fondo, y foco atrapado dentro.
 */
export function AppMenuDrawer({
  isOpen,
  activeTab,
  onClose,
  onSelectTab,
  returnFocusRef,
  ...treeProps
}: AppMenuDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const returnTarget = returnFocusRef.current;
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      returnTarget?.focus({ preventScroll: true });
    };
  }, [isOpen, onClose, returnFocusRef]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className="absolute inset-0 bg-black/40 drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="app-menu-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-menu-title"
        className="drawer-panel absolute inset-y-0 left-0 w-[320px] max-w-[82vw] bg-[var(--bg-paper)] border-r border-[var(--border-hairline)] flex flex-col"
      >
        <div className="h-14 md:h-16 px-4 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] shrink-0">
          <span id="app-menu-title" className="font-serif text-lg font-semibold text-[var(--text-ink)]">
            Menú
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)]"
          >
            <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 pb-[calc(2rem+env(safe-area-inset-bottom))] space-y-5">
          <section aria-labelledby="app-menu-modules" className="space-y-1.5">
            <h2 id="app-menu-modules" className="px-1 font-sans text-xs font-semibold uppercase tracking-wide text-[var(--text-subtle)]">
              Módulos
            </h2>
            <ul className="grid grid-cols-3 gap-1.5">
              {APP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-[60px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                        active
                          ? 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal-border)] text-[var(--accent-teal)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--accent-teal)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={active ? 2 : 1.65} aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="app-menu-course" className="space-y-1.5">
            <h2 id="app-menu-course" className="px-1 font-sans text-xs font-semibold uppercase tracking-wide text-[var(--text-subtle)]">
              Índice del curso
            </h2>
            <StudyNavTree isStudyActive={activeTab === 'taller'} {...treeProps} />
          </section>

          <OfflinePanel />
        </div>
      </div>
    </div>
  );
}
