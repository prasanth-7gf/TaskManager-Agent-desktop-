import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  StickyNote,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import type {Priority} from '../types/todo';

export const TD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface TooltipProps {
  label: string;
  children: ReactNode;
  side?: 'top' | 'bottom';
}

export function Tooltip({label, children, side = 'top'}: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.span
            role="tooltip"
            initial={{opacity: 0, y: side === 'top' ? 3 : -3, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: side === 'top' ? 3 : -3, scale: 0.96}}
            transition={{duration: 0.14, ease: TD_EASE}}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 whitespace-nowrap border"
            style={{
              [side === 'top' ? 'bottom' : 'top']: 'calc(100% + 6px)',
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: 'var(--td-tooltip-bg)',
              color: 'var(--td-tooltip-text)',
              borderColor: 'var(--td-tooltip-border)',
              boxShadow: 'var(--td-shadow-subtle)',
              fontSize: 'var(--td-text-11)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function NoteStatusIcon({
  hasNote,
  size = 14,
}: {
  hasNote: boolean;
  size?: number;
}) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <StickyNote
        size={size}
        strokeWidth={1.5}
        style={{
          color: hasNote ? 'var(--td-accent-text)' : 'var(--td-text-muted)',
          fill: hasNote ? 'var(--td-accent-tint-strong)' : 'none',
        }}
        aria-hidden="true"
      />
      {hasNote && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5"
          style={{
            width: '5px',
            height: '5px',
            borderRadius: 'var(--td-radius-pill)',
            backgroundColor: 'var(--td-accent-solid)',
          }}
        />
      )}
    </span>
  );
}

export function TaskSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading tasks">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="border flex items-center gap-3"
          style={{
            height: '62px',
            padding: 'var(--td-space-3) var(--td-space-4)',
            borderRadius: 'var(--td-radius-card)',
            backgroundColor: 'var(--td-surface)',
            borderColor: 'var(--td-border)',
          }}
        >
          <div
            className="td-skeleton shrink-0"
            style={{
              width: '20px',
              height: '20px',
              borderRadius: 'var(--td-radius-pill)',
            }}
          />
          <div className="flex-1 space-y-2">
            <div
              className="td-skeleton"
              style={{
                width: i === 0 ? '62%' : i === 1 ? '48%' : '74%',
                height: '12px',
                borderRadius: '6px',
              }}
            />
            <div
              className="td-skeleton"
              style={{
                width: '32%',
                height: '10px',
                borderRadius: '6px',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

interface TaskCheckboxProps {
  checked: boolean;
  onChange: () => void;
  size?: 'sm' | 'md';
  ariaLabel: string;
}

export function TaskCheckbox({
  checked,
  onChange,
  size = 'md',
  ariaLabel,
}: TaskCheckboxProps) {
  const dim = size === 'sm' ? 18 : 20;
  const iconSize = size === 'sm' ? 11 : 12;

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      whileHover={{scale: 1.06}}
      whileTap={{scale: 0.92}}
      transition={{duration: 0.16, ease: TD_EASE}}
      className="td-focus-ring shrink-0 inline-flex items-center justify-center cursor-pointer border transition-colors"
      style={{
        width: `${dim}px`,
        height: `${dim}px`,
        borderRadius: 'var(--td-radius-pill)',
        background: checked ? 'var(--td-accent-gradient)' : 'transparent',
        borderColor: checked ? 'transparent' : 'var(--td-border-strong)',
        boxShadow: checked
          ? '0 2px 8px rgba(99, 102, 241, 0.35)'
          : 'var(--td-inner-highlight)',
      }}
    >
      <AnimatePresence initial={false}>
        {checked && (
          <motion.svg
            key="check"
            width={iconSize}
            height={iconSize}
            viewBox="0 0 14 14"
            fill="none"
            initial={{scale: 0.6, opacity: 0}}
            animate={{scale: 1, opacity: 1}}
            exit={{scale: 0.6, opacity: 0}}
            transition={{duration: 0.18, ease: TD_EASE}}
          >
            <motion.path
              d="M2.5 7.5L5.5 10.5L11.5 3.5"
              stroke="var(--td-text-on-accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{pathLength: 0}}
              animate={{pathLength: 1}}
              transition={{duration: 0.2, ease: TD_EASE}}
            />
          </motion.svg>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export const PRIORITY_CONFIG: Record<
  Priority,
  {label: string; bg: string; color: string; bar: string}
> = {
  low: {
    label: 'Low',
    bg: 'var(--td-priority-low-bg)',
    color: 'var(--td-priority-low-text)',
    bar: 'var(--td-priority-low-bar)',
  },
  medium: {
    label: 'Medium',
    bg: 'var(--td-priority-med-bg)',
    color: 'var(--td-priority-med-text)',
    bar: 'var(--td-priority-med-bar)',
  },
  high: {
    label: 'High',
    bg: 'var(--td-priority-high-bg)',
    color: 'var(--td-priority-high-text)',
    bar: 'var(--td-priority-high-bar)',
  },
};

export function PriorityBadge({priority}: {priority: Priority}) {
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0"
      style={{
        padding: '2px var(--td-space-2)',
        borderRadius: 'var(--td-radius-pill)',
        backgroundColor: cfg.bg,
        color: cfg.color,
        fontSize: 'var(--td-text-11)',
        fontWeight: 'var(--td-weight-medium)',
        lineHeight: '16px',
      }}
    >
      <Flag size={10} strokeWidth={1.75} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

interface PriorityDropdownProps {
  value: Priority | null;
  onChange: (priority: Priority | null) => void;
  compact?: boolean;
}

export function PriorityDropdown({
  value,
  onChange,
  compact = false,
}: PriorityDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const current = value ? PRIORITY_CONFIG[value] : null;

  return (
    <div ref={containerRef} className="relative inline-block">
      <motion.button
        type="button"
        whileTap={{scale: 0.97}}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="td-focus-ring inline-flex items-center gap-1.5 cursor-pointer border whitespace-nowrap shrink-0 transition-colors"
        style={{
          height: compact ? '28px' : '32px',
          padding: '0 var(--td-space-3)',
          borderRadius: 'var(--td-radius-control)',
          backgroundColor: current ? current.bg : 'var(--td-surface)',
          borderColor: open ? 'var(--td-accent-solid)' : 'var(--td-border)',
          color: current ? current.color : 'var(--td-text-muted)',
          fontSize: 'var(--td-text-12)',
          fontWeight: 'var(--td-weight-medium)',
        }}
      >
        <Flag size={13} strokeWidth={1.5} aria-hidden="true" />
        <span>{current ? current.label : 'Priority'}</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{opacity: 0, y: -4, scale: 0.97}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: -4, scale: 0.97}}
            transition={{duration: 0.15, ease: TD_EASE}}
            className="absolute left-0 mt-1 z-40 border"
            style={{
              minWidth: '148px',
              padding: 'var(--td-space-1)',
              borderRadius: 'var(--td-radius-card)',
              backgroundColor: 'var(--td-elevated)',
              borderColor: 'var(--td-border-strong)',
              boxShadow: 'var(--td-shadow-popup)',
            }}
          >
            {(['high', 'medium', 'low'] as Priority[]).map((lvl) => {
              const cfg = PRIORITY_CONFIG[lvl];
              const selected = value === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(lvl);
                    setOpen(false);
                  }}
                  className="td-focus-ring w-full flex items-center justify-between cursor-pointer text-left transition-colors"
                  style={{
                    padding: '6px var(--td-space-2)',
                    borderRadius: 'var(--td-radius-control)',
                    backgroundColor: selected
                      ? 'var(--td-surface-hover)'
                      : 'transparent',
                    color: cfg.color,
                    fontSize: 'var(--td-text-12)',
                    fontWeight: 'var(--td-weight-medium)',
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <Flag size={12} strokeWidth={1.6} aria-hidden="true" />
                    {cfg.label}
                  </span>
                  {selected && <Check size={12} strokeWidth={1.75} />}
                </button>
              );
            })}
            <div
              className="my-1"
              style={{
                height: '1px',
                backgroundColor: 'var(--td-border)',
              }}
            />
            <button
              type="button"
              role="option"
              aria-selected={value === null}
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className="td-focus-ring w-full flex items-center justify-between cursor-pointer text-left transition-colors"
              style={{
                padding: '6px var(--td-space-2)',
                borderRadius: 'var(--td-radius-control)',
                color: 'var(--td-text-muted)',
                fontSize: 'var(--td-text-12)',
              }}
            >
              <span>No priority</span>
              {value === null && <Check size={12} strokeWidth={1.75} />}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const toISO = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const formatDueDate = (iso: string): string => {
  const today = new Date();
  const todayStr = toISO(today);
  const tmrw = new Date(today);
  tmrw.setDate(tmrw.getDate() + 1);
  if (iso === todayStr) return 'Today';
  if (iso === toISO(tmrw)) return 'Tomorrow';
  const [y, m, d] = iso.split('-').map(Number);
  const parsed = new Date(y, (m || 1) - 1, d || 1);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

interface DatePickerButtonProps {
  value: string | null;
  onChange: (date: string | null) => void;
  compact?: boolean;
}

export function DatePickerButton({
  value,
  onChange,
  compact = false,
}: DatePickerButtonProps) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    if (value) {
      const [y, m] = value.split('-').map(Number);
      return new Date(y, (m || 1) - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = toISO(new Date());

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const pickRelative = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    onChange(toISO(d));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <motion.button
        type="button"
        whileTap={{scale: 0.97}}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="td-focus-ring inline-flex items-center gap-1.5 cursor-pointer border whitespace-nowrap shrink-0 transition-colors"
        style={{
          height: compact ? '28px' : '32px',
          padding: '0 var(--td-space-3)',
          borderRadius: 'var(--td-radius-control)',
          backgroundColor: value ? 'var(--td-accent-tint)' : 'var(--td-surface)',
          borderColor: open ? 'var(--td-accent-solid)' : 'var(--td-border)',
          color: value ? 'var(--td-accent-text)' : 'var(--td-text-muted)',
          fontSize: 'var(--td-text-12)',
          fontWeight: 'var(--td-weight-medium)',
        }}
      >
        <Calendar size={13} strokeWidth={1.5} aria-hidden="true" />
        <span className="td-tabular">
          {value ? formatDueDate(value) : 'Due date'}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{opacity: 0, y: -4, scale: 0.97}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: -4, scale: 0.97}}
            transition={{duration: 0.15, ease: TD_EASE}}
            className="absolute left-0 mt-1 z-40 border"
            style={{
              width: '240px',
              padding: 'var(--td-space-3)',
              borderRadius: 'var(--td-radius-card)',
              backgroundColor: 'var(--td-elevated)',
              borderColor: 'var(--td-border-strong)',
              boxShadow: 'var(--td-shadow-popup)',
            }}
          >
            <div className="flex items-center gap-1 mb-2">
              <button
                type="button"
                onClick={() => pickRelative(0)}
                className="td-focus-ring flex-1 cursor-pointer transition-colors"
                style={{
                  padding: '4px var(--td-space-2)',
                  borderRadius: 'var(--td-radius-control)',
                  backgroundColor: 'var(--td-surface-hover)',
                  color: 'var(--td-text)',
                  fontSize: 'var(--td-text-11)',
                  fontWeight: 'var(--td-weight-medium)',
                }}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => pickRelative(1)}
                className="td-focus-ring flex-1 cursor-pointer transition-colors"
                style={{
                  padding: '4px var(--td-space-2)',
                  borderRadius: 'var(--td-radius-control)',
                  backgroundColor: 'var(--td-surface-hover)',
                  color: 'var(--td-text)',
                  fontSize: 'var(--td-text-11)',
                  fontWeight: 'var(--td-weight-medium)',
                }}
              >
                Tomorrow
              </button>
              {value && (
                <button
                  type="button"
                  aria-label="Clear due date"
                  onClick={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                  className="td-focus-ring cursor-pointer inline-flex items-center justify-center"
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: 'var(--td-radius-control)',
                    color: 'var(--td-text-muted)',
                  }}
                >
                  <X size={12} strokeWidth={1.5} />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                className="td-focus-ring cursor-pointer inline-flex items-center justify-center"
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: 'var(--td-radius-control)',
                  color: 'var(--td-text-muted)',
                }}
              >
                <ChevronLeft size={14} strokeWidth={1.5} />
              </button>
              <span
                style={{
                  fontSize: 'var(--td-text-12)',
                  fontWeight: 'var(--td-weight-semibold)',
                  color: 'var(--td-text)',
                }}
              >
                {viewMonth.toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                className="td-focus-ring cursor-pointer inline-flex items-center justify-center"
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: 'var(--td-radius-control)',
                  color: 'var(--td-text-muted)',
                }}
              >
                <ChevronRight size={14} strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                <span
                  key={idx}
                  style={{
                    fontSize: 'var(--td-text-11)',
                    color: 'var(--td-text-muted)',
                    fontWeight: 'var(--td-weight-medium)',
                  }}
                >
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} />;
                const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isSelected = value === iso;
                const isToday = todayStr === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className="td-tabular td-focus-ring cursor-pointer inline-flex items-center justify-center transition-colors"
                    style={{
                      height: '28px',
                      borderRadius: 'var(--td-radius-control)',
                      fontSize: 'var(--td-text-12)',
                      fontWeight: isSelected
                        ? 'var(--td-weight-semibold)'
                        : 'var(--td-weight-regular)',
                      background: isSelected
                        ? 'var(--td-accent-gradient)'
                        : 'transparent',
                      color: isSelected
                        ? 'var(--td-text-on-accent)'
                        : isToday
                          ? 'var(--td-accent-text)'
                          : 'var(--td-text)',
                      border:
                        isToday && !isSelected
                          ? '1px solid var(--td-accent-solid)'
                          : '1px solid transparent',
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (val: T) => void;
  layoutId: string;
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  fullWidth = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`${fullWidth ? 'flex w-full' : 'inline-flex'} items-center border`}
      style={{
        padding: '3px',
        gap: '2px',
        borderRadius: 'var(--td-radius-control)',
        backgroundColor: 'var(--td-surface)',
        borderColor: 'var(--td-border)',
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative td-focus-ring inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              fullWidth ? 'flex-1' : ''
            }`}
            style={{
              height: '28px',
              padding: '0 var(--td-space-3)',
              borderRadius: '6px',
              fontSize: 'var(--td-text-12)',
              fontWeight: 'var(--td-weight-medium)',
              color: active ? 'var(--td-text)' : 'var(--td-text-muted)',
              zIndex: 1,
            }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{duration: 0.2, ease: TD_EASE}}
                className="absolute inset-0 border"
                style={{
                  borderRadius: '6px',
                  backgroundColor: 'var(--td-elevated)',
                  borderColor: 'var(--td-border-strong)',
                  boxShadow: 'var(--td-shadow-subtle)',
                  zIndex: -1,
                }}
              />
            )}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className="td-tabular"
                style={{
                  fontSize: 'var(--td-text-11)',
                  color: active ? 'var(--td-accent-text)' : 'var(--td-text-muted)',
                }}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
}

export function ToggleSwitch({checked, onChange, ariaLabel}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className="td-focus-ring relative inline-flex items-center cursor-pointer shrink-0 border transition-colors"
      style={{
        width: '40px',
        height: '22px',
        padding: '2px',
        borderRadius: 'var(--td-radius-pill)',
        background: checked
          ? 'var(--td-accent-gradient)'
          : 'var(--td-surface-hover)',
        borderColor: checked ? 'transparent' : 'var(--td-border-strong)',
      }}
    >
      <motion.span
        layout
        transition={{duration: 0.18, ease: TD_EASE}}
        style={{
          width: '16px',
          height: '16px',
          borderRadius: 'var(--td-radius-pill)',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.28)',
          marginLeft: checked ? '18px' : '0px',
        }}
      />
    </button>
  );
}
