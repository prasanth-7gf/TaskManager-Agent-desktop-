import {motion} from 'motion/react';
import {TD_EASE} from './CustomControls';

interface ProgressRingProps {
  completed: number;
  total: number;
  size?: number;
  showLabel?: boolean;
  withGlow?: boolean;
}

export function ProgressRing({
  completed,
  total,
  size = 28,
  showLabel = true,
  withGlow = true,
}: ProgressRingProps) {
  const effectiveSize = total >= 10 && size < 34 ? 34 : size;
  const strokeWidth = 2.5;
  const radius = (effectiveSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total === 0 ? 0 : Math.min(1, Math.max(0, completed / total));
  const strokeDashoffset = circumference * (1 - ratio);
  const allDone = total > 0 && completed === total;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{width: `${effectiveSize}px`, height: `${effectiveSize}px`}}
      aria-label={`${completed} of ${total} tasks completed`}
    >
      {withGlow && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: 'scale(1.55)',
            background: 'var(--td-ring-glow)',
            borderRadius: 'var(--td-radius-pill)',
          }}
        />
      )}

      <svg
        width={effectiveSize}
        height={effectiveSize}
        viewBox={`0 0 ${effectiveSize} ${effectiveSize}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="td-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--td-accent-start)" />
            <stop offset="100%" stopColor="var(--td-accent-end)" />
          </linearGradient>
        </defs>
        <circle
          cx={effectiveSize / 2}
          cy={effectiveSize / 2}
          r={radius}
          fill="none"
          stroke="var(--td-ring-track)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={effectiveSize / 2}
          cy={effectiveSize / 2}
          r={radius}
          fill="none"
          stroke={allDone ? 'var(--td-ring-complete)' : 'url(#td-ring-grad)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{strokeDashoffset}}
          transition={{duration: 0.35, ease: TD_EASE}}
        />
      </svg>

      {showLabel && (
        <span
          className="td-tabular absolute inset-0 flex items-center justify-center"
          style={{
            fontSize: effectiveSize >= 32 ? '10px' : '9px',
            fontWeight: 'var(--td-weight-semibold)',
            color: allDone ? 'var(--td-success-text)' : 'var(--td-text)',
            letterSpacing: '-0.02em',
          }}
        >
          {completed}/{total}
        </span>
      )}
    </div>
  );
}
