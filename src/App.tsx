import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Menu, Moon, Sun } from 'lucide-react';
import { APP_NAV_ITEMS, AppMenuDrawer } from './components/AppMenuDrawer';
import { FlashcardsView } from './components/FlashcardsView';
import { OfflineToast } from './components/OfflineToast';
import { PracticaView } from './components/PracticaView';
import { TallerView } from './components/TallerView';
import { StudyNavTarget, StudySubView, getInitialOpenCards } from './data/studyNav';
import { AppTab, FlashcardStatus, PersistedStudyState, UnitFilter } from './data/types';
import { DESKTOP_QUERY, useMediaQuery } from './hooks/useMediaQuery';
import { stopAudio } from './utils/audio';
import {
  loadStudyState,
  recordDailyChallenge,
  saveStudyState,
  setFlashcardProgress,
} from './utils/storage';
import { ThemeMode, applyTheme, getInitialTheme, subscribeSystemTheme } from './utils/theme';

const SIDEBAR_PREF_KEY = 'easyenglish_sidebar_collapsed';

function readSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('taller');
  const [unitFilter, setUnitFilter] = useState<UnitFilter>('all');
  const [studyState, setStudyState] = useState<PersistedStudyState>(() => loadStudyState());
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  // Navegación de Estudio (elevada aquí para poder llegar desde cualquier módulo)
  const [studySubView, setStudySubView] = useState<StudySubView>('verbs');
  const [openCardIds, setOpenCardIds] = useState<Record<string, boolean>>(getInitialOpenCards);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [pendingAnchor, setPendingAnchor] = useState<{ id: string; nonce: number } | null>(null);

  // Menú global
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readSidebarCollapsed);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  useEffect(() => {
    saveStudyState(studyState);
  }, [studyState]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => subscribeSystemTheme(setTheme), []);

  // Al pasar a escritorio el drawer deja de ser necesario en Estudio.
  useEffect(() => {
    if (isDesktop && activeTab === 'taller' && menuOpen) setMenuOpen(false);
  }, [isDesktop, activeTab, menuOpen]);

  // Scroll suave al tema elegido, una vez que la sección está en el DOM.
  useEffect(() => {
    if (!pendingAnchor) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const candidates = Array.from(
          document.querySelectorAll<HTMLElement>(`[data-study-anchor="${pendingAnchor.id}"]`)
        );
        const target = candidates.find((el) => el.offsetParent !== null) ?? candidates[0];
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setPendingAnchor(null);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [pendingAnchor]);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    setTheme(next);
  };

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const handleTabChange = (next: AppTab) => {
    setMenuOpen(false);
    if (next === activeTab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    stopAudio();
    setActiveTab(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleMenuButton = () => {
    if (isDesktop && activeTab === 'taller') {
      setSidebarCollapsed((prev) => {
        const next = !prev;
        try {
          window.localStorage.setItem(SIDEBAR_PREF_KEY, next ? '1' : '0');
        } catch {
          // Preferencia no persistible: se mantiene solo en memoria.
        }
        return next;
      });
      return;
    }
    setMenuOpen((open) => !open);
  };

  /** Navegación desde el índice (drawer o sidebar), válida desde cualquier módulo. */
  const handleSelectStudyTarget = (target: StudyNavTarget) => {
    setMenuOpen(false);
    if (activeTab !== 'taller') {
      stopAudio();
      setActiveTab('taller');
    }
    setActiveTopicId(target.id);
    setUnitFilter(target.unitId);
    if (target.targetSubView) setStudySubView(target.targetSubView);
    if (target.cardId) {
      const cardId = target.cardId;
      setOpenCardIds((prev) => ({ ...prev, [cardId]: true }));
    }
    if (target.anchorId) {
      setPendingAnchor({ id: target.anchorId, nonce: Date.now() });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleChangeUnitFilter = (unit: UnitFilter) => {
    setActiveTopicId(null);
    setUnitFilter(unit);
  };

  const handleChangeSubView = (view: StudySubView) => {
    setActiveTopicId(null);
    setStudySubView(view);
  };

  const handleToggleCard = (id: string) => {
    setOpenCardIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCompleteChallenge = (score: number, total: number, scope: UnitFilter) => {
    setStudyState((prev) => recordDailyChallenge(prev, score, total, scope));
  };

  const handleMarkCard = (cardId: string, status: FlashcardStatus) => {
    setStudyState((prev) => setFlashcardProgress(prev, cardId, status));
  };

  const handleUpdateGappedAnswer = (gap: number, letter: string) => {
    setStudyState((prev) => ({
      ...prev,
      gappedReadingAnswers: { ...prev.gappedReadingAnswers, [gap]: letter },
    }));
  };

  const handleResetGappedAnswers = () => {
    setStudyState((prev) => ({ ...prev, gappedReadingAnswers: {} }));
  };

  const menuTogglesSidebar = isDesktop && activeTab === 'taller';
  const menuButtonLabel = menuTogglesSidebar
    ? sidebarCollapsed
      ? 'Mostrar índice del curso'
      : 'Ocultar índice del curso'
    : menuOpen
      ? 'Cerrar menú'
      : 'Abrir menú';

  return (
    <div className="min-h-dvh bg-[var(--bg-paper)] text-[var(--text-ink)] flex flex-col">
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[var(--bg-header)] backdrop-blur-sm border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl h-full mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Menú + Wordmark */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={handleMenuButton}
              aria-label={menuButtonLabel}
              title={menuButtonLabel}
              aria-expanded={menuTogglesSidebar ? !sidebarCollapsed : menuOpen}
              aria-controls={menuTogglesSidebar ? 'study-sidebar' : 'app-menu-drawer'}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -ml-1 rounded-xl text-[var(--text-ink)] hover:bg-[var(--bg-inset)] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('taller')}
              className="inline-flex items-center font-serif text-xl font-semibold tracking-tight text-[var(--text-ink)] whitespace-nowrap shrink-0 min-h-[44px] px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] rounded"
            >
              <span className="inline-flex items-baseline gap-1.5">
                <span>EasyEnglish</span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent-ochre)]" aria-hidden="true" />
              </span>
            </button>
          </div>

          {/* Navegación principal de escritorio */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-1.5 p-1 rounded-full bg-[var(--bg-inset)] border border-[var(--border-hairline)]"
          >
            {APP_NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[36px] px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
                    active
                      ? 'bg-[var(--btn-ink-bg)] text-[var(--btn-ink-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Racha + Tema */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleTabChange('practica')}
              aria-label={`Racha diaria: ${studyState.currentStreak} ${studyState.currentStreak === 1 ? 'día' : 'días'}. Mejor racha: ${studyState.bestStreak}. Ir a Práctica`}
              title={`Racha diaria: ${studyState.currentStreak} días (Mejor: ${studyState.bestStreak})`}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-ochre)] text-sm font-medium text-[var(--text-ink)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
            >
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  studyState.currentStreak > 0 ? 'text-[var(--accent-ochre)]' : 'text-[var(--text-subtle)]'
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="font-mono tabular-nums font-semibold">{studyState.currentStreak}</span>
              <span className="text-[var(--text-muted)] font-normal">
                {studyState.currentStreak === 1 ? 'día' : 'días'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] p-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:border-[var(--accent-teal)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.65} aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.65} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <AppMenuDrawer
        isOpen={menuOpen}
        activeTab={activeTab}
        onClose={closeMenu}
        onSelectTab={handleTabChange}
        returnFocusRef={menuButtonRef}
        unitFilter={unitFilter}
        activeSubView={studySubView}
        activeTopicId={activeTopicId}
        onSelectTarget={handleSelectStudyTarget}
      />

      <main
        className={`flex-1 w-full ${
          activeTab === 'taller' ? 'max-w-7xl' : 'max-w-6xl'
        } mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 md:pt-8 pb-mobile-nav`}
      >
        {activeTab === 'taller' && (
          <TallerView
            unitFilter={unitFilter}
            onChangeUnitFilter={handleChangeUnitFilter}
            subView={studySubView}
            onChangeSubView={handleChangeSubView}
            openCardIds={openCardIds}
            onToggleCard={handleToggleCard}
            activeTopicId={activeTopicId}
            onSelectTarget={handleSelectStudyTarget}
            showSidebar={!sidebarCollapsed}
            gappedAnswers={studyState.gappedReadingAnswers}
            onUpdateGappedAnswer={handleUpdateGappedAnswer}
            onResetGappedAnswers={handleResetGappedAnswers}
          />
        )}

        {activeTab === 'practica' && (
          <PracticaView
            unitFilter={unitFilter}
            onChangeUnitFilter={handleChangeUnitFilter}
            currentStreak={studyState.currentStreak}
            bestStreak={studyState.bestStreak}
            onCompleteChallenge={handleCompleteChallenge}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            unitFilter={unitFilter}
            onChangeUnitFilter={handleChangeUnitFilter}
            flashcardStatus={studyState.flashcardStatus}
            onMarkCard={handleMarkCard}
          />
        )}
      </main>

      <OfflineToast />

      {/* Barra inferior fija (móvil) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-nav-mobile)] backdrop-blur-sm border-t border-[var(--border-hairline)] pb-safe"
      >
        <div className="grid grid-cols-3 h-[56px]">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-teal)] ${
                  active ? 'text-[var(--accent-teal)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-[var(--accent-teal)] rounded-full"
                  />
                )}
                <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.65} aria-hidden="true" />
                <span className="text-xs font-medium tracking-tight leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
