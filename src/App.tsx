import { useEffect, useState } from 'react';
import { BookOpen, Flame, Layers, Moon, Sun, Target } from 'lucide-react';
import { FlashcardsView } from './components/FlashcardsView';
import { PracticaView } from './components/PracticaView';
import { TallerView } from './components/TallerView';
import { AppTab, FlashcardStatus, PersistedStudyState, UnitFilter } from './data/types';
import { stopAudio } from './utils/audio';
import {
  loadStudyState,
  recordDailyChallenge,
  saveStudyState,
  setFlashcardProgress,
} from './utils/storage';
import { ThemeMode, applyTheme, getInitialTheme } from './utils/theme';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof BookOpen }> = [
  { id: 'taller', label: 'Estudio', icon: BookOpen },
  { id: 'practica', label: 'Práctica', icon: Target },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('taller');
  const [unitFilter, setUnitFilter] = useState<UnitFilter>('all');
  const [studyState, setStudyState] = useState<PersistedStudyState>(() => loadStudyState());
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  useEffect(() => {
    saveStudyState(studyState);
  }, [studyState]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleTabChange = (next: AppTab) => {
    stopAudio();
    setActiveTab(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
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
      gappedReadingAnswers: {
        ...prev.gappedReadingAnswers,
        [gap]: letter,
      },
    }));
  };

  const handleResetGappedAnswers = () => {
    setStudyState((prev) => ({
      ...prev,
      gappedReadingAnswers: {},
    }));
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-paper)] text-[var(--text-ink)] flex flex-col">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[var(--bg-header)] backdrop-blur-sm border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('taller')}
            className="inline-flex items-baseline gap-1.5 font-serif text-lg md:text-xl font-semibold tracking-tight text-[var(--text-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] rounded"
          >
            <span>EasyEnglish</span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent-ochre)]" aria-hidden="true" />
          </button>

          {/* Desktop Tactile Pill Navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-1.5 p-1 rounded-full bg-[var(--bg-inset)] border border-[var(--border-hairline)]"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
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

          {/* Right Controls: Streak Pill + Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleTabChange('practica')}
              title={`Racha diaria: ${studyState.currentStreak} días (Mejor: ${studyState.bestStreak})`}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-ochre)] text-xs sm:text-sm font-medium text-[var(--text-ink)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
            >
              <Flame
                className={`w-4 h-4 shrink-0 ${
                  studyState.currentStreak > 0 ? 'text-[var(--accent-ochre)]' : 'text-[var(--text-subtle)]'
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="font-mono tabular-nums font-semibold">
                {studyState.currentStreak}
              </span>
              <span className="text-[var(--text-muted)] font-normal">
                {studyState.currentStreak === 1 ? 'día' : 'días'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[36px] sm:min-w-[36px] p-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:border-[var(--accent-teal)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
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

      {/* Main Editorial Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 md:pt-8 pb-24 md:pb-14">
        {activeTab === 'taller' && (
          <TallerView
            unitFilter={unitFilter}
            onChangeUnitFilter={setUnitFilter}
            gappedAnswers={studyState.gappedReadingAnswers}
            onUpdateGappedAnswer={handleUpdateGappedAnswer}
            onResetGappedAnswers={handleResetGappedAnswers}
          />
        )}

        {activeTab === 'practica' && (
          <PracticaView
            unitFilter={unitFilter}
            onChangeUnitFilter={setUnitFilter}
            currentStreak={studyState.currentStreak}
            bestStreak={studyState.bestStreak}
            onCompleteChallenge={handleCompleteChallenge}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            unitFilter={unitFilter}
            flashcardStatus={studyState.flashcardStatus}
            onMarkCard={handleMarkCard}
          />
        )}
      </main>

      {/* Mobile Fixed Thumb Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-nav-mobile)] backdrop-blur-sm border-t border-[var(--border-hairline)] pb-safe"
      >
        <div className="grid grid-cols-3 h-[56px]">
          {NAV_ITEMS.map((item) => {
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
                <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2 : 1.65} />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
