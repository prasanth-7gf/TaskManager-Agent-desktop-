import {
  BookOpen,
  Eye,
  EyeOff,
  LayoutGrid,
  Power,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {
  AppSettings,
  AppState,
  CreateTaskPayload,
  PopupMeta,
  ResolvedTheme,
  UpdateTaskPayload,
} from '../types/todo';
import {TD_EASE} from './CustomControls';
import {MainApp} from './MainApp';
import {PopupPanel} from './PopupPanel';
import {SetupGuideModal} from './SetupGuideModal';
import {
  WIDGET_FRAME_H,
  WIDGET_FRAME_W,
  WIDGET_ORB_CENTER_X,
  WIDGET_ORB_CENTER_Y,
  WidgetIcon,
} from './WidgetIcon';

interface DesktopSimulatorProps {
  state: AppState;
  resolvedTheme: ResolvedTheme;
  isLoading?: boolean;
  onAddTask: (payload: CreateTaskPayload) => void;
  onToggleTask: (id: string) => void;
  onUpdateTask: (payload: UpdateTaskPayload) => void;
  onDeleteTask: (id: string) => void;
  onUpdateScratchpad: (value: string) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
}

const POPUP_W = 360;
const POPUP_H = 560;
const POPUP_GAP = 12;
const ORB_VISUAL_RADIUS = 32;

export function DesktopSimulator({
  state,
  resolvedTheme,
  isLoading = false,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateScratchpad,
  onUpdateSettings,
}: DesktopSimulatorProps) {
  const desktopRef = useRef<HTMLDivElement>(null);
  const [desktopSize, setDesktopSize] = useState({width: 1280, height: 760});
  const [mainWindowOpen, setMainWindowOpen] = useState(true);
  const [popupOpen, setPopupOpen] = useState(false);
  const [trayMenuOpen, setTrayMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // Position of the 184x116 widget frame inside the simulated desktop
  const [orbPos, setOrbPos] = useState<{x: number; y: number} | null>(null);

  useEffect(() => {
    const updateBounds = () => {
      if (!desktopRef.current) return;
      const rect = desktopRef.current.getBoundingClientRect();
      setDesktopSize({width: rect.width, height: rect.height});
    };
    updateBounds();
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, []);

  const effectiveOrbPos = useMemo(() => {
    const minX = -(WIDGET_ORB_CENTER_X - ORB_VISUAL_RADIUS - 12);
    const maxX = Math.max(
      minX,
      desktopSize.width - (WIDGET_ORB_CENTER_X + ORB_VISUAL_RADIUS) - 14,
    );
    const minY = -(WIDGET_ORB_CENTER_Y - ORB_VISUAL_RADIUS - 12);
    const maxY = Math.max(
      minY,
      desktopSize.height - (WIDGET_ORB_CENTER_Y + ORB_VISUAL_RADIUS) - 56,
    );
    if (!orbPos) {
      return {
        x: maxX - 10,
        y: Math.min(maxY, 72),
      };
    }
    return {
      x: Math.max(minX, Math.min(maxX, orbPos.x)),
      y: Math.max(minY, Math.min(maxY, orbPos.y)),
    };
  }, [orbPos, desktopSize]);

  const pendingCount = useMemo(
    () => state.tasks.filter((t) => !t.completed).length,
    [state.tasks],
  );

  // Compute smart left/right 360x560 Popup placement relative to the orb's visual circle
  const popupPlacement = useMemo((): {
    left: number;
    top: number;
    meta: PopupMeta;
  } => {
    const orbCenterX = effectiveOrbPos.x + WIDGET_ORB_CENTER_X;
    const orbCenterY = effectiveOrbPos.y + WIDGET_ORB_CENTER_Y;
    const orbLeft = orbCenterX - ORB_VISUAL_RADIUS;
    const orbRight = orbCenterX + ORB_VISUAL_RADIUS;

    const spaceLeft = orbLeft;
    const spaceRight = desktopSize.width - orbRight;
    const side: 'left' | 'right' = spaceLeft >= spaceRight ? 'left' : 'right';

    let left =
      side === 'left'
        ? orbLeft - POPUP_W - POPUP_GAP
        : orbRight + POPUP_GAP;
    left = Math.max(12, Math.min(desktopSize.width - POPUP_W - 12, left));

    const maxTop = Math.max(12, desktopSize.height - POPUP_H - 54);
    const top = Math.max(12, Math.min(maxTop, orbCenterY - 76));
    const caretOffsetY = orbCenterY - top;

    return {
      left,
      top,
      meta: {side, caretOffsetY},
    };
  }, [effectiveOrbPos, desktopSize]);

  const handleMoveOrbBy = (dx: number, dy: number) => {
    setOrbPos((prev) => {
      const base = prev ?? effectiveOrbPos;
      const minX = -(WIDGET_ORB_CENTER_X - ORB_VISUAL_RADIUS - 12);
      const maxX = Math.max(
        minX,
        desktopSize.width - (WIDGET_ORB_CENTER_X + ORB_VISUAL_RADIUS) - 14,
      );
      const minY = -(WIDGET_ORB_CENTER_Y - ORB_VISUAL_RADIUS - 12);
      const maxY = Math.max(
        minY,
        desktopSize.height - (WIDGET_ORB_CENTER_Y + ORB_VISUAL_RADIUS) - 56,
      );
      return {
        x: Math.max(minX, Math.min(maxX, base.x + dx)),
        y: Math.max(minY, Math.min(maxY, base.y + dy)),
      };
    });
  };

  useEffect(() => {
    if (!trayMenuOpen) return;
    const closeTray = () => setTrayMenuOpen(false);
    window.addEventListener('mousedown', closeTray);
    return () => window.removeEventListener('mousedown', closeTray);
  }, [trayMenuOpen]);

  return (
    <div
      ref={desktopRef}
      className="td-theme-surface relative w-full h-screen overflow-hidden select-none"
      style={{
        backgroundColor: 'var(--td-bg)',
        backgroundImage:
          resolvedTheme === 'dark'
            ? 'radial-gradient(circle at 80% 18%, rgba(99, 102, 241, 0.14), transparent 44%), radial-gradient(circle at 18% 82%, rgba(139, 92, 246, 0.10), transparent 42%)'
            : 'radial-gradient(circle at 80% 18%, rgba(99, 102, 241, 0.10), transparent 45%), radial-gradient(circle at 18% 82%, rgba(139, 92, 246, 0.08), transparent 45%)',
      }}
    >
      {/* Main Window Surface */}
      <div
        className="w-full h-full flex items-center justify-center"
        style={{
          padding: '18px 24px 62px',
        }}
      >
        <AnimatePresence>
          {mainWindowOpen ? (
            <motion.div
              key="sim-main-window"
              initial={{opacity: 0, scale: 0.97, y: 8}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.95, y: 12}}
              transition={{duration: 0.2, ease: TD_EASE}}
              className="w-full h-full"
              style={{maxWidth: '1080px', maxHeight: '760px'}}
            >
              <MainApp
                state={state}
                resolvedTheme={resolvedTheme}
                isLoading={isLoading}
                onAddTask={onAddTask}
                onToggleTask={onToggleTask}
                onUpdateTask={onUpdateTask}
                onDeleteTask={onDeleteTask}
                onUpdateSettings={onUpdateSettings}
                onPreviewMinimize={() => setMainWindowOpen(false)}
                onPreviewCloseToTray={() => setMainWindowOpen(false)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="sim-minimized-hint"
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0}}
              transition={{duration: 0.18, ease: TD_EASE}}
              className="text-center border"
              style={{
                padding: 'var(--td-space-6)',
                borderRadius: 'var(--td-radius-card)',
                backgroundColor: 'var(--td-surface)',
                borderColor: 'var(--td-border)',
                boxShadow: 'var(--td-shadow-card)',
                maxWidth: '360px',
              }}
            >
              <p
                className="td-heading"
                style={{
                  margin: 0,
                  fontSize: 'var(--td-text-16)',
                  fontWeight: 'var(--td-weight-semibold)',
                  color: 'var(--td-text)',
                }}
              >
                TaskDot is running in the tray
              </p>
              <p
                style={{
                  marginTop: 'var(--td-space-1)',
                  marginBottom: 'var(--td-space-4)',
                  fontSize: 'var(--td-text-13)',
                  color: 'var(--td-text-muted)',
                }}
              >
                Click the floating widget orb or use the taskbar tray icon below to reopen.
              </p>
              <motion.button
                type="button"
                whileHover={{y: -1}}
                whileTap={{scale: 0.97}}
                onClick={() => setMainWindowOpen(true)}
                className="td-focus-ring cursor-pointer"
                style={{
                  height: '32px',
                  padding: '0 var(--td-space-4)',
                  borderRadius: 'var(--td-radius-control)',
                  background: 'var(--td-accent-gradient)',
                  color: 'var(--td-text-on-accent)',
                  fontSize: 'var(--td-text-12)',
                  fontWeight: 'var(--td-weight-medium)',
                }}
              >
                Open TaskDot Window
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Outside-click backdrop when popup is open */}
      {popupOpen && (
        <div
          aria-hidden="true"
          onClick={() => setPopupOpen(false)}
          className="fixed inset-0 z-30"
        />
      )}

      {/* Simulated Smart-Positioned 360x560 Popup Panel */}
      <AnimatePresence>
        {popupOpen && state.settings.showWidget && (
          <div
            className="fixed z-40"
            style={{
              left: `${popupPlacement.left}px`,
              top: `${popupPlacement.top}px`,
            }}
          >
            <PopupPanel
              tasks={state.tasks}
              scratchpad={state.scratchpad}
              meta={popupPlacement.meta}
              isLoading={isLoading}
              onToggleTask={onToggleTask}
              onUpdateTask={onUpdateTask}
              onUpdateScratchpad={onUpdateScratchpad}
              onOpenFullApp={() => {
                setPopupOpen(false);
                setMainWindowOpen(true);
              }}
              onClose={() => setPopupOpen(false)}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Simulated Always-on-Top Floating Widget Orb */}
      <AnimatePresence>
        {state.settings.showWidget && (
          <motion.div
            initial={{opacity: 0, scale: 0.85}}
            animate={{opacity: 1, scale: 1}}
            exit={{opacity: 0, scale: 0.85}}
            transition={{duration: 0.2, ease: TD_EASE}}
            className="fixed z-40 pointer-events-none"
            style={{
              left: `${effectiveOrbPos.x}px`,
              top: `${effectiveOrbPos.y}px`,
              width: `${WIDGET_FRAME_W}px`,
              height: `${WIDGET_FRAME_H}px`,
            }}
          >
            <WidgetIcon
              emoji={state.settings.widgetEmoji}
              pendingCount={pendingCount}
              totalCount={state.tasks.length}
              popupOpen={popupOpen}
              onTogglePopup={() => setPopupOpen((prev) => !prev)}
              onMoveBy={handleMoveOrbBy}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simulated Windows 11 Taskbar & System Tray */}
      <footer
        className="td-theme-surface fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between border-t"
        style={{
          height: '44px',
          padding: '0 var(--td-space-4)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border)',
        }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMainWindowOpen((prev) => !prev)}
            className="td-focus-ring inline-flex items-center gap-2 cursor-pointer border transition-colors"
            style={{
              height: '30px',
              padding: '0 var(--td-space-3)',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: mainWindowOpen
                ? 'var(--td-elevated)'
                : 'transparent',
              borderColor: mainWindowOpen
                ? 'var(--td-border-strong)'
                : 'var(--td-border)',
              color: 'var(--td-text)',
              fontSize: 'var(--td-text-12)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          >
            <LayoutGrid
              size={14}
              strokeWidth={1.5}
              style={{color: 'var(--td-accent-text)'}}
            />
            <span>TaskDot</span>
          </button>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="td-focus-ring inline-flex items-center gap-1.5 cursor-pointer border transition-colors"
            style={{
              height: '30px',
              padding: '0 var(--td-space-3)',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: 'transparent',
              borderColor: 'var(--td-border)',
              color: 'var(--td-text-muted)',
              fontSize: 'var(--td-text-12)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          >
            <BookOpen size={14} strokeWidth={1.5} />
            <span>Windows .exe Guide</span>
          </button>
        </div>

        {/* System Tray Area */}
        <div
          className="relative flex items-center gap-2"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span
            className="hidden md:inline"
            style={{
              fontSize: 'var(--td-text-11)',
              color: 'var(--td-text-muted)',
            }}
          >
            Drag orb to reposition · Click orb for popup
          </span>

          <button
            type="button"
            onClick={() => setTrayMenuOpen((prev) => !prev)}
            aria-label="Open TaskDot system tray menu"
            aria-expanded={trayMenuOpen}
            className="td-focus-ring inline-flex items-center gap-1.5 cursor-pointer border"
            style={{
              height: '30px',
              padding: '0 var(--td-space-2)',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: trayMenuOpen
                ? 'var(--td-elevated)'
                : 'transparent',
              borderColor: trayMenuOpen
                ? 'var(--td-border-strong)'
                : 'var(--td-border)',
              color: 'var(--td-text)',
              fontSize: 'var(--td-text-12)',
            }}
          >
            <span
              className="inline-block"
              style={{
                width: '10px',
                height: '10px',
                borderRadius: 'var(--td-radius-pill)',
                background: 'var(--td-accent-gradient)',
              }}
            />
            <span>Tray</span>
          </button>

          <AnimatePresence>
            {trayMenuOpen && (
              <motion.div
                initial={{opacity: 0, y: 6, scale: 0.96}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 6, scale: 0.96}}
                transition={{duration: 0.15, ease: TD_EASE}}
                className="absolute right-0 bottom-10 z-50 border"
                style={{
                  width: '190px',
                  padding: 'var(--td-space-1)',
                  borderRadius: 'var(--td-radius-card)',
                  backgroundColor: 'var(--td-elevated)',
                  borderColor: 'var(--td-border-strong)',
                  boxShadow: 'var(--td-shadow-popup)',
                }}
                role="menu"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMainWindowOpen(true);
                    setTrayMenuOpen(false);
                  }}
                  className="td-focus-ring w-full flex items-center gap-2 cursor-pointer text-left transition-colors hover:bg-white/5"
                  style={{
                    padding: '8px var(--td-space-2)',
                    borderRadius: 'var(--td-radius-control)',
                    color: 'var(--td-text)',
                    fontSize: 'var(--td-text-12)',
                    fontWeight: 'var(--td-weight-medium)',
                  }}
                >
                  <LayoutGrid size={14} strokeWidth={1.5} />
                  Open App
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onUpdateSettings({showWidget: !state.settings.showWidget});
                    setTrayMenuOpen(false);
                  }}
                  className="td-focus-ring w-full flex items-center gap-2 cursor-pointer text-left transition-colors hover:bg-white/5"
                  style={{
                    padding: '8px var(--td-space-2)',
                    borderRadius: 'var(--td-radius-control)',
                    color: 'var(--td-text)',
                    fontSize: 'var(--td-text-12)',
                    fontWeight: 'var(--td-weight-medium)',
                  }}
                >
                  {state.settings.showWidget ? (
                    <EyeOff size={14} strokeWidth={1.5} />
                  ) : (
                    <Eye size={14} strokeWidth={1.5} />
                  )}
                  {state.settings.showWidget ? 'Hide Widget' : 'Show Widget'}
                </button>
                <div
                  className="my-1"
                  style={{height: '1px', backgroundColor: 'var(--td-border)'}}
                />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPopupOpen(false);
                    setMainWindowOpen(false);
                    setTrayMenuOpen(false);
                  }}
                  className="td-focus-ring w-full flex items-center gap-2 cursor-pointer text-left transition-colors hover:bg-white/5"
                  style={{
                    padding: '8px var(--td-space-2)',
                    borderRadius: 'var(--td-radius-control)',
                    color: 'var(--td-danger-text)',
                    fontSize: 'var(--td-text-12)',
                    fontWeight: 'var(--td-weight-medium)',
                  }}
                >
                  <Power size={14} strokeWidth={1.5} />
                  Minimize All
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </footer>

      {/* Setup Guide Modal */}
      <AnimatePresence>
        {guideOpen && <SetupGuideModal onClose={() => setGuideOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}
