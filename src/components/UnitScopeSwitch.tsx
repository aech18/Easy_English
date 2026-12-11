import { UnitFilter } from '../data/types';
import { UNITS } from '../data/units';

interface UnitScopeSwitchProps {
  value: UnitFilter;
  onChange: (unit: UnitFilter) => void;
  allLabel: string;
  ariaLabel: string;
  className?: string;
}

/** Selector segmentado de alcance (Todas / U1 / U2 …), generado desde `UNITS`. */
export function UnitScopeSwitch({
  value,
  onChange,
  allLabel,
  ariaLabel,
  className = '',
}: UnitScopeSwitchProps) {
  const options: Array<{ id: UnitFilter; short: string; long: string }> = [
    { id: 'all', short: allLabel, long: allLabel },
    ...UNITS.map((unit, idx) => ({ id: unit.id, short: `U${idx + 1}`, long: unit.code })),
  ];

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-1 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-full overflow-x-auto max-w-full no-scrollbar ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            aria-label={opt.long}
            onClick={() => onChange(opt.id)}
            className={`min-h-[40px] min-w-[44px] inline-flex items-center justify-center px-3 sm:px-3.5 py-1 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-teal)] ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] border border-[var(--border-hairline)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] border border-transparent'
            }`}
          >
            <span className="sm:hidden" aria-hidden="true">{opt.short}</span>
            <span className="hidden sm:inline" aria-hidden="true">{opt.long}</span>
          </button>
        );
      })}
    </div>
  );
}
