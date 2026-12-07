import {Sparkles} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {TD_EASE} from './CustomControls';

interface WidgetIconProps {
  emoji: string;
  pendingCount: number;
  totalCount: number;
  popupOpen?: boolean;
  onTogglePopup: () => void;
  onMoveBy: (dx: number, dy: number) => void;
  onCommitPosition?: () => void;
  onSetInteractive?: (interactive: boolean) => void;
}

const DRAG_THRESHOLD_PX = 5;
const RING_SIZE = 64;
const RING_STROKE = 2.5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// Outer transparent frame leaves >= 16px glow padding and room for hover tooltip
export const WIDGET_FRAME_W = 184;
export const WIDGET_FRAME_H = 116;
export const WIDGET_ORB_CENTER_X = WIDGET_FRAME_W / 2; // 92
export const WIDGET_ORB_CENTER_Y = 70; // 14px+ bottom margin below 64px ring

export function WidgetIcon({
  emoji,
  pendingCount,
  totalCount,
  popupOpen = false,
  onTogglePopup,
  onMoveBy,
  onCommitPosition,
  onSetInteractive,
}: WidgetIconProps) {
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [sparkleBurst, setSparkleBurst] = useState(false);

  const completedCount = Math.max(0, totalCount - pendingCount);
  const allDone = totalCount > 0 && pendingCount === 0;
  const progressRatio =
    totalCount === 0 ? 0 : Math.min(1, completedCount / totalCount);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  const prevAllDoneRef = useRef(allDone);

  useEffect(() => {
    // Trigger one-shot sparkle animation when transitioning to all tasks complete
    if (allDone && !prevAllDoneRef.current) {
      setSparkleBurst(true);
      const timer = window.setTimeout(() => setSparkleBurst(false), 1100);
      prevAllDoneRef.current = true;
      return () => window.clearTimeout(timer);
    }
    prevAllDoneRef.current = allDone;
    return undefined;
  }, [allDone]);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    exceededThreshold: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    exceededThreshold: false,
  });

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    onSetInteractive?.(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.screenX,
      startY: e.screenY,
      lastX: e.screenX,
      lastY: e.screenY,
      exceededThreshold: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const totalDistance = Math.hypot(
      e.screenX - state.startX,
      e.screenY - state.startY,
    );

    if (!state.exceededThreshold && totalDistance >= DRAG_THRESHOLD_PX) {
      state.exceededThreshold = true;
      setDragging(true);
    }

    if (state.exceededThreshold) {
      const dx = Math.round(e.screenX - state.lastX);
      const dy = Math.round(e.screenY - state.lastY);
      if (dx !== 0 || dy !== 0) {
        onMoveBy(dx, dy);
        state.lastX += dx;
        state.lastY += dy;
      }
    }
  };

  const finishPointer = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDrag = state.exceededThreshold;
    state.active = false;
    state.exceededThreshold = false;
    setDragging(false);

    if (wasDrag) {
      onCommitPosition?.();
    } else {
      onTogglePopup();
    }
  };

  const tooltipText =
    totalCount === 0
      ? 'No tasks - click to open'
      : pendingCount === 0
        ? 'All done - click to open'
        : `${pendingCount} pending - click to open`;

  return (
    <div
      className="relative flex flex-col items-center justify-end select-none pointer-events-none"
      style={{
        width: `${WIDGET_FRAME_W}px`,
        height: `${WIDGET_FRAME_H}px`,
        paddingBottom: '14px',
      }}
    >
      {/* Hover Tooltip */}
      <AnimatePresence>
        {hovered && !dragging && !popupOpen && (
          <motion.div
            role="tooltip"
            initial={{opacity: 0, y: 4, scale: 0.95}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 4, scale: 0.95}}
            transition={{duration: 0.15, ease: TD_EASE}}
            className="pointer-events-none mb-2 whitespace-nowrap border"
            style={{
              padding: '4px 10px',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: 'var(--td-tooltip-bg)',
              color: 'var(--td-tooltip-text)',
              borderColor: 'var(--td-tooltip-border)',
              boxShadow: 'var(--td-shadow-subtle)',
              fontSize: 'var(--td-text-11)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          >
            {tooltipText}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Orb + Outer SVG Progress Ring */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={`TaskDot widget, ${tooltipText}`}
        aria-expanded={popupOpen}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onMouseEnter={() => {
          setHovered(true);
          onSetInteractive?.(true);
        }}
        onMouseLeave={() => {
          setHovered(false);
          if (!dragRef.current.active) {
            onSetInteractive?.(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTogglePopup();
          }
        }}
        animate={{
          scale: dragging ? 0.95 : hovered ? 1.08 : 1,
          opacity: dragging ? 0.88 : 1,
        }}
        transition={{duration: 0.18, ease: TD_EASE}}
        className="pointer-events-auto td-focus-ring relative flex items-center justify-center"
        style={{
          width: `${RING_SIZE}px`,
          height: `${RING_SIZE}px`,
          borderRadius: 'var(--td-radius-pill)',
          cursor: dragging ? 'grabbing' : 'pointer',
          touchAction: 'none',
        }}
      >
        {/* Circular Progress Ring framing the 56px orb */}
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="td-widget-ring-grad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="var(--td-accent-start)" />
              <stop offset="100%" stopColor="var(--td-accent-end)" />
            </linearGradient>
          </defs>
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke="var(--td-ring-track)"
            strokeWidth={RING_STROKE}
          />
          <motion.circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke={
              allDone ? 'var(--td-ring-complete)' : 'url(#td-widget-ring-grad)'
            }
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            initial={false}
            animate={{strokeDashoffset}}
            transition={{duration: 0.35, ease: TD_EASE}}
          />
        </svg>

        {/* Inner 56px Orb */}
        <div
          className={`relative flex items-center justify-center border ${
            !hovered && !dragging && !allDone ? 'td-orb-idle' : ''
          }`}
          style={{
            width: '56px',
            height: '56px',
            borderRadius: 'var(--td-radius-pill)',
            background: 'var(--td-orb-bg)',
            borderColor: allDone
              ? 'var(--td-ring-complete)'
              : popupOpen
                ? 'var(--td-accent-solid)'
                : 'var(--td-orb-border)',
            boxShadow: allDone
              ? 'var(--td-inner-highlight), var(--td-shadow-orb-complete)'
              : hovered
                ? 'var(--td-inner-highlight), var(--td-shadow-orb-hover)'
                : 'var(--td-inner-highlight), var(--td-shadow-orb)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              fontSize: '26px',
              lineHeight: 1,
              transform: 'translateY(1px)',
            }}
          >
            {emoji}
          </span>

          {/* One-shot sparkle burst when all tasks complete */}
          <AnimatePresence>
            {sparkleBurst && (
              <motion.span
                initial={{opacity: 0, scale: 0.5, rotate: -20}}
                animate={{opacity: [0, 1, 0], scale: [0.6, 1.3, 1.4], rotate: 18}}
                exit={{opacity: 0}}
                transition={{duration: 0.9, ease: TD_EASE}}
                className="pointer-events-none absolute -top-2 -left-2"
                style={{color: 'var(--td-success-text)'}}
              >
                <Sparkles size={18} strokeWidth={1.75} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Pending Count Badge */}
        <AnimatePresence>
          {pendingCount > 0 && (
            <motion.span
              key={pendingCount}
              initial={{scale: 0.65, opacity: 0}}
              animate={{scale: [1.18, 1], opacity: 1}}
              exit={{scale: 0.6, opacity: 0}}
              transition={{duration: 0.2, ease: TD_EASE}}
              className="td-tabular absolute -top-0.5 -right-0.5 flex items-center justify-center pointer-events-none"
              style={{
                minWidth: '20px',
                height: '20px',
                padding: '0 5px',
                borderRadius: 'var(--td-radius-pill)',
                background: 'var(--td-accent-gradient)',
                color: 'var(--td-text-on-accent)',
                border: '2px solid var(--td-badge-border)',
                fontSize: 'var(--td-text-11)',
                fontWeight: 'var(--td-weight-semibold)',
                lineHeight: 1,
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.35)',
              }}
            >
              {pendingCount > 99 ? '99+' : pendingCount}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
