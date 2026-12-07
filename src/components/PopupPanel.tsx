import confetti from 'canvas-confetti';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  NotebookPen,
  Sparkles,
} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {
  addDaysISO,
  formatRelativeTime,
  getGreeting,
  getTodayISO,
  isOverdueDate,
} from '../bridge/taskdotBridge';
import type {
  PopupMeta,
  PopupTab,
  Task,
  UpdateTaskPayload,
} from '../types/todo';
import {
  formatDueDate,
  NoteStatusIcon,
  PRIORITY_CONFIG,
  SegmentedControl,
  TaskCheckbox,
  TaskSkeleton,
  TD_EASE,
  Tooltip,
} from './CustomControls';
import {ProgressRing} from './ProgressRing';

interface PopupPanelProps {
  tasks: Task[];
  scratchpad: string;
  meta: PopupMeta;
  isLoading?: boolean;
  onToggleTask: (id: string) => void;
  onUpdateTask: (payload: UpdateTaskPayload) => void;
  onUpdateScratchpad: (value: string) => void;
  onOpenFullApp: () => void;
  onClose: () => void;
}

interface TaskGroup {
  key: string;
  label: string;
  tasks: Task[];
}

const sortPendingFirst = (list: Task[]): Task[] => {
  const pending = list.filter((t) => !t.completed);
  const done = list.filter((t) => t.completed);
  return [...pending, ...done];
};

export function PopupPanel({
  tasks,
  scratchpad,
  meta,
  isLoading = false,
  onToggleTask,
  onUpdateTask,
  onUpdateScratchpad,
  onOpenFullApp,
  onClose,
}: PopupPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<PopupTab>('today');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);

  // Per-task inline note draft & debounced auto-save (500ms)
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSavedVisible, setNoteSavedVisible] = useState(false);
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  const noteSaveTimerRef = useRef<number | null>(null);
  const noteSavedHideRef = useRef<number | null>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Collapsible global Scratchpad draft & debounced auto-save
  const [scratchDraft, setScratchDraft] = useState(scratchpad);
  const [scratchSavedVisible, setScratchSavedVisible] = useState(false);
  const scratchTimerRef = useRef<number | null>(null);
  const scratchHideRef = useRef<number | null>(null);

  // Relative-time ticker for "Edited X min ago"
  const [, setTimeTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTimeTick((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setScratchDraft(scratchpad);
  }, [scratchpad]);

  // Sync expanded task note from IPC updates when user is not mid-keystroke
  const expandedTask = useMemo(
    () => tasks.find((t) => t.id === expandedTaskId) ?? null,
    [tasks, expandedTaskId],
  );

  useEffect(() => {
    if (!expandedTask) {
      setNoteDraft('');
      return;
    }
    if (!isNoteFocused) {
      setNoteDraft(expandedTask.notes);
    }
  }, [expandedTask?.id, expandedTask?.notes, isNoteFocused]);

  useEffect(() => {
    return () => {
      if (noteSaveTimerRef.current) window.clearTimeout(noteSaveTimerRef.current);
      if (noteSavedHideRef.current) window.clearTimeout(noteSavedHideRef.current);
      if (scratchTimerRef.current) window.clearTimeout(scratchTimerRef.current);
      if (scratchHideRef.current) window.clearTimeout(scratchHideRef.current);
    };
  }, []);

  const counts = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    return {total, completed, pending};
  }, [tasks]);

  const allTasksDone = counts.total > 0 && counts.pending === 0;
  const prevAllDoneRef = useRef(allTasksDone);

  useEffect(() => {
    if (allTasksDone && !prevAllDoneRef.current && !prefersReducedMotion) {
      try {
        confetti({
          particleCount: 38,
          spread: 58,
          origin: {y: 0.6},
          colors: ['#6366F1', '#8B5CF6', '#4ADE80', '#FBBF24'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti errors in headless test environments
      }
    }
    prevAllDoneRef.current = allTasksDone;
  }, [allTasksDone, prefersReducedMotion]);

  const todayISO = getTodayISO();
  const tomorrowISO = addDaysISO(1);

  const tabCounts = useMemo(() => {
    const todayCount = tasks.filter(
      (t) => !t.completed && (!t.dueDate || t.dueDate <= todayISO),
    ).length;
    const upcomingCount = tasks.filter(
      (t) => !t.completed && t.dueDate && t.dueDate > todayISO,
    ).length;
    const doneCount = tasks.filter((t) => t.completed).length;
    return {todayCount, upcomingCount, doneCount};
  }, [tasks, todayISO]);

  const groups = useMemo<TaskGroup[]>(() => {
    if (activeTab === 'today') {
      const overdue = sortPendingFirst(
        tasks.filter((t) => t.dueDate && t.dueDate < todayISO && !t.completed),
      );
      const todayList = sortPendingFirst(
        tasks.filter(
          (t) =>
            (!t.dueDate || t.dueDate === todayISO) ||
            (t.completed && t.dueDate && t.dueDate < todayISO),
        ),
      );
      const result: TaskGroup[] = [];
      if (overdue.length > 0) {
        result.push({key: 'overdue', label: 'Overdue', tasks: overdue});
      }
      if (todayList.length > 0) {
        result.push({key: 'today', label: 'Today', tasks: todayList});
      }
      return result;
    }

    if (activeTab === 'upcoming') {
      const upcoming = tasks.filter((t) => t.dueDate && t.dueDate > todayISO);
      const tomorrow = sortPendingFirst(
        upcoming.filter((t) => t.dueDate === tomorrowISO),
      );
      const later = sortPendingFirst(
        upcoming.filter((t) => t.dueDate && t.dueDate > tomorrowISO),
      );
      const result: TaskGroup[] = [];
      if (tomorrow.length > 0) {
        result.push({key: 'tomorrow', label: 'Tomorrow', tasks: tomorrow});
      }
      if (later.length > 0) {
        result.push({key: 'later', label: 'Later', tasks: later});
      }
      return result;
    }

    const done = tasks.filter((t) => t.completed);
    return done.length > 0
      ? [{key: 'completed', label: 'Completed', tasks: done}]
      : [];
  }, [tasks, activeTab, todayISO, tomorrowISO]);

  const flatVisibleTasks = useMemo(
    () => groups.flatMap((g) => g.tasks),
    [groups],
  );

  const flushPendingNoteSave = (taskId: string, text: string) => {
    if (noteSaveTimerRef.current) {
      window.clearTimeout(noteSaveTimerRef.current);
      noteSaveTimerRef.current = null;
      onUpdateTask({id: taskId, notes: text});
    }
  };

  const toggleExpandTask = (task: Task, focusEditor = false) => {
    if (expandedTaskId && expandedTaskId !== task.id) {
      flushPendingNoteSave(expandedTaskId, noteDraft);
    }
    if (expandedTaskId === task.id) {
      flushPendingNoteSave(task.id, noteDraft);
      setExpandedTaskId(null);
      setIsNoteFocused(false);
    } else {
      setExpandedTaskId(task.id);
      setFocusedTaskId(task.id);
      setNoteDraft(task.notes);
      setNoteSavedVisible(false);
      if (focusEditor) {
        window.setTimeout(() => noteTextareaRef.current?.focus(), 60);
      }
    }
  };

  const handleTaskNoteChange = (taskId: string, nextValue: string) => {
    setNoteDraft(nextValue);
    if (noteSaveTimerRef.current) window.clearTimeout(noteSaveTimerRef.current);
    if (noteSavedHideRef.current) window.clearTimeout(noteSavedHideRef.current);

    noteSaveTimerRef.current = window.setTimeout(() => {
      noteSaveTimerRef.current = null;
      onUpdateTask({id: taskId, notes: nextValue});
      setNoteSavedVisible(true);
      noteSavedHideRef.current = window.setTimeout(() => {
        setNoteSavedVisible(false);
      }, 1600);
    }, 500);
  };

  const handleScratchChange = (next: string) => {
    setScratchDraft(next);
    if (scratchTimerRef.current) window.clearTimeout(scratchTimerRef.current);
    if (scratchHideRef.current) window.clearTimeout(scratchHideRef.current);

    scratchTimerRef.current = window.setTimeout(() => {
      onUpdateScratchpad(next);
      setScratchSavedVisible(true);
      scratchHideRef.current = window.setTimeout(() => {
        setScratchSavedVisible(false);
      }, 1600);
    }, 500);
  };

  // Popup keyboard navigation: Up/Down, Space to toggle, N to open note, Esc to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'TEXTAREA' || target?.tagName === 'INPUT';

      if (e.key === 'Escape') {
        if (isEditingText && target) {
          target.blur();
          return;
        }
        if (expandedTaskId) {
          setExpandedTaskId(null);
          return;
        }
        onClose();
        return;
      }

      if (isEditingText || flatVisibleTasks.length === 0) return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = flatVisibleTasks.findIndex((t) => t.id === focusedTaskId);
        const nextIdx =
          e.key === 'ArrowDown'
            ? idx < 0
              ? 0
              : Math.min(flatVisibleTasks.length - 1, idx + 1)
            : idx <= 0
              ? 0
              : idx - 1;
        setFocusedTaskId(flatVisibleTasks[nextIdx].id);
      } else if (e.key === ' ' && focusedTaskId) {
        e.preventDefault();
        onToggleTask(focusedTaskId);
      } else if ((e.key === 'n' || e.key === 'N') && focusedTaskId) {
        e.preventDefault();
        const task = flatVisibleTasks.find((t) => t.id === focusedTaskId);
        if (task) toggleExpandTask(task, true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flatVisibleTasks, focusedTaskId, expandedTaskId, onClose, onToggleTask]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    [],
  );

  const slideOriginX = meta.side === 'left' ? 12 : -12;
  const clampedCaretY = Math.max(28, Math.min(520, meta.caretOffsetY));

  return (
    <motion.div
      initial={{opacity: 0, scale: 0.95, x: slideOriginX}}
      animate={{opacity: 1, scale: 1, x: 0}}
      exit={{opacity: 0, scale: 0.95, x: slideOriginX}}
      transition={{duration: 0.18, ease: TD_EASE}}
      className="relative flex flex-col select-none border"
      style={{
        width: 'var(--td-popup-w)',
        height: 'var(--td-popup-h)',
        borderRadius: 'var(--td-radius-popup)',
        backgroundColor: 'var(--td-popup-bg)',
        backgroundImage: 'var(--td-popup-bg-texture)',
        borderColor: 'var(--td-border-strong)',
        boxShadow: 'var(--td-inner-highlight), var(--td-shadow-popup)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        color: 'var(--td-text)',
      }}
      role="dialog"
      aria-label="TaskDot quick popup"
    >
      {/* Subtle noise texture layer */}
      <div
        aria-hidden="true"
        className="td-noise-texture absolute inset-0 pointer-events-none"
        style={{borderRadius: 'var(--td-radius-popup)'}}
      />

      {/* Directional caret pointing toward the widget orb */}
      <span
        aria-hidden="true"
        className="absolute pointer-events-none"
        style={{
          top: `${clampedCaretY - 6}px`,
          [meta.side === 'left' ? 'right' : 'left']: '-6px',
          width: '12px',
          height: '12px',
          transform: 'rotate(45deg)',
          backgroundColor: 'var(--td-popup-bg)',
          borderTop:
            meta.side === 'left'
              ? '1px solid var(--td-border-strong)'
              : 'none',
          borderRight:
            meta.side === 'left'
              ? '1px solid var(--td-border-strong)'
              : 'none',
          borderBottom:
            meta.side === 'right'
              ? '1px solid var(--td-border-strong)'
              : 'none',
          borderLeft:
            meta.side === 'right'
              ? '1px solid var(--td-border-strong)'
              : 'none',
        }}
      />

      {/* Fixed Header: Greeting + Date + Circular Completion Ring */}
      <div
        className="relative shrink-0 border-b"
        style={{
          padding: 'var(--td-space-3) var(--td-space-4)',
          borderTopLeftRadius: 'var(--td-radius-popup)',
          borderTopRightRadius: 'var(--td-radius-popup)',
          background: 'var(--td-popup-header-tint)',
          borderColor: 'var(--td-border)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              className="td-heading truncate"
              style={{
                margin: 0,
                fontSize: 'var(--td-text-16)',
                fontWeight: 'var(--td-weight-semibold)',
                color: 'var(--td-text)',
              }}
            >
              {getGreeting()}
            </h2>
            <p
              className="td-tabular"
              style={{
                margin: '2px 0 0',
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text-muted)',
              }}
            >
              {todayFormatted}
            </p>
          </div>

          <ProgressRing
            completed={counts.completed}
            total={counts.total}
            size={28}
            withGlow
          />
        </div>

        {/* Segmented Tab Control: Today / Upcoming / Done */}
        <div className="mt-3">
          <SegmentedControl<PopupTab>
            layoutId="popup-tab-segment"
            fullWidth
            value={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              setFocusedTaskId(null);
            }}
            options={[
              {value: 'today', label: 'Today', count: tabCounts.todayCount},
              {
                value: 'upcoming',
                label: 'Upcoming',
                count: tabCounts.upcomingCount,
              },
              {value: 'done', label: 'Done', count: tabCounts.doneCount},
            ]}
          />
        </div>
      </div>

      {/* Scrollable Task List Area (supports 20+ tasks smoothly) */}
      <div
        className="relative td-scroll flex-1 min-h-0"
        style={{padding: 'var(--td-space-3)'}}
      >
        {isLoading ? (
          <TaskSkeleton />
        ) : (
          <div className="space-y-3">
            {/* All Tasks Done Celebration Banner */}
            <AnimatePresence>
              {allTasksDone && activeTab === 'today' && (
                <motion.div
                  initial={{opacity: 0, scale: 0.96, y: -4}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.96}}
                  transition={{duration: 0.22, ease: TD_EASE}}
                  className="flex items-center gap-2.5 border"
                  style={{
                    padding: 'var(--td-space-2) var(--td-space-3)',
                    borderRadius: 'var(--td-radius-card)',
                    backgroundColor: 'var(--td-success-bg)',
                    borderColor: 'var(--td-border)',
                    color: 'var(--td-success-text)',
                  }}
                >
                  <Sparkles size={16} strokeWidth={1.6} className="shrink-0" />
                  <span
                    style={{
                      fontSize: 'var(--td-text-13)',
                      fontWeight: 'var(--td-weight-medium)',
                    }}
                  >
                    All done. Nice work.
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {groups.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center text-center px-4">
                <div
                  className="inline-flex items-center justify-center mb-3"
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--td-radius-pill)',
                    backgroundColor: 'var(--td-accent-tint)',
                    color: 'var(--td-accent-text)',
                  }}
                >
                  {activeTab === 'upcoming' ? (
                    <CalendarDays size={22} strokeWidth={1.5} />
                  ) : (
                    <CheckCircle2 size={22} strokeWidth={1.5} />
                  )}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'var(--td-text-14)',
                    fontWeight: 'var(--td-weight-semibold)',
                    color: 'var(--td-text)',
                  }}
                >
                  {activeTab === 'done'
                    ? 'No completed tasks yet.'
                    : activeTab === 'upcoming'
                      ? 'No upcoming tasks scheduled.'
                      : 'All clear. Enjoy your day.'}
                </p>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: 'var(--td-text-12)',
                    color: 'var(--td-text-muted)',
                  }}
                >
                  Open the full app to add or schedule tasks.
                </p>
              </div>
            ) : (
              groups.map((group) => (
                <div key={group.key} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span
                      style={{
                        fontSize: 'var(--td-text-11)',
                        fontWeight: 'var(--td-weight-semibold)',
                        color:
                          group.key === 'overdue'
                            ? 'var(--td-overdue-text)'
                            : 'var(--td-text-muted)',
                      }}
                    >
                      {group.label}
                    </span>
                    <span
                      className="td-tabular"
                      style={{
                        fontSize: 'var(--td-text-11)',
                        color: 'var(--td-text-muted)',
                      }}
                    >
                      {group.tasks.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {group.tasks.map((task) => {
                        const isExpanded = expandedTaskId === task.id;
                        const isFocused = focusedTaskId === task.id;
                        const hasNote = task.notes.trim().length > 0;
                        const overdue = isOverdueDate(
                          task.dueDate,
                          task.completed,
                        );
                        const priorityCfg = task.priority
                          ? PRIORITY_CONFIG[task.priority]
                          : null;
                        const editedAgo = formatRelativeTime(
                          task.notesUpdatedAt,
                        );

                        return (
                          <motion.div
                            key={task.id}
                            layout
                            initial={{opacity: 0, y: 4}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -4}}
                            whileHover={!isExpanded ? {y: -1} : undefined}
                            transition={{duration: 0.18, ease: TD_EASE}}
                            onClick={() => setFocusedTaskId(task.id)}
                            className="relative overflow-hidden border transition-colors"
                            style={{
                              borderRadius: 'var(--td-radius-card)',
                              backgroundColor: isExpanded
                                ? 'var(--td-elevated)'
                                : 'var(--td-surface)',
                              borderColor: isFocused
                                ? 'var(--td-accent-solid)'
                                : 'var(--td-border)',
                              boxShadow: isFocused
                                ? 'var(--td-focus-ring)'
                                : 'var(--td-inner-highlight)',
                            }}
                          >
                            {/* Soft 3px Priority Left Accent Bar */}
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-0 bottom-0"
                              style={{
                                width: '3px',
                                backgroundColor: priorityCfg
                                  ? priorityCfg.bar
                                  : 'var(--td-priority-none-bar)',
                              }}
                            />

                            {/* Collapsed Row (min 52px) */}
                            <div
                              className="flex items-start gap-2.5 pl-3.5 pr-2.5 py-2.5 transition-colors hover:bg-white/[0.03]"
                              style={{minHeight: '52px'}}
                            >
                              <div className="pt-0.5">
                                <TaskCheckbox
                                  size="sm"
                                  checked={task.completed}
                                  onChange={() => onToggleTask(task.id)}
                                  ariaLabel={`Toggle "${task.title}"`}
                                />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-1.5">
                                  <span
                                    className="truncate transition-all"
                                    title={task.title}
                                    style={{
                                      fontSize: 'var(--td-text-14)',
                                      fontWeight: 'var(--td-weight-medium)',
                                      lineHeight: '19px',
                                      color: task.completed
                                        ? 'var(--td-text-muted)'
                                        : 'var(--td-text)',
                                      opacity: task.completed ? 0.5 : 1,
                                      textDecoration: task.completed
                                        ? 'line-through'
                                        : 'none',
                                      transitionDuration: '200ms',
                                    }}
                                  >
                                    {task.title}
                                  </span>

                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <Tooltip
                                      label={
                                        isExpanded
                                          ? 'Hide note'
                                          : hasNote
                                            ? 'Edit note (N)'
                                            : 'Add note (N)'
                                      }
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleExpandTask(task, true);
                                        }}
                                        aria-label={`Toggle note for "${task.title}"`}
                                        aria-expanded={isExpanded}
                                        className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors"
                                        style={{
                                          width: '24px',
                                          height: '24px',
                                          borderRadius: '6px',
                                          backgroundColor: isExpanded
                                            ? 'var(--td-accent-tint)'
                                            : 'transparent',
                                        }}
                                      >
                                        <NoteStatusIcon
                                          hasNote={hasNote}
                                          size={13}
                                        />
                                      </button>
                                    </Tooltip>

                                    <Tooltip
                                      label={
                                        isExpanded ? 'Collapse' : 'Expand note'
                                      }
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleExpandTask(task, false);
                                        }}
                                        aria-label={
                                          isExpanded
                                            ? 'Collapse note'
                                            : 'Expand note'
                                        }
                                        className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-transform"
                                        style={{
                                          width: '20px',
                                          height: '24px',
                                          borderRadius: '6px',
                                          color: 'var(--td-text-muted)',
                                          transform: isExpanded
                                            ? 'rotate(180deg)'
                                            : 'rotate(0deg)',
                                        }}
                                      >
                                        <ChevronDown
                                          size={13}
                                          strokeWidth={1.5}
                                        />
                                      </button>
                                    </Tooltip>
                                  </div>
                                </div>

                                {/* 1-line faded note preview when note exists & collapsed */}
                                {hasNote && !isExpanded && (
                                  <p
                                    className="truncate m-0 mt-0.5"
                                    style={{
                                      fontSize: 'var(--td-text-11)',
                                      color: 'var(--td-text-muted)',
                                      opacity: task.completed ? 0.45 : 0.78,
                                    }}
                                  >
                                    {task.notes.replace(/\s+/g, ' ').trim()}
                                  </p>
                                )}

                                {/* Compact Metadata Chips Line */}
                                {(priorityCfg || task.dueDate || hasNote) && (
                                  <div
                                    className="flex flex-wrap items-center gap-1.5 mt-1.5"
                                    style={{
                                      opacity: task.completed ? 0.55 : 1,
                                    }}
                                  >
                                    {priorityCfg && (
                                      <span
                                        className="inline-flex items-center gap-1 border"
                                        style={{
                                          padding: '1px 6px',
                                          borderRadius: 'var(--td-radius-pill)',
                                          backgroundColor: priorityCfg.bg,
                                          borderColor: 'transparent',
                                          color: priorityCfg.color,
                                          fontSize: 'var(--td-text-11)',
                                          fontWeight: 'var(--td-weight-medium)',
                                        }}
                                      >
                                        <span
                                          aria-hidden="true"
                                          style={{
                                            width: '5px',
                                            height: '5px',
                                            borderRadius:
                                              'var(--td-radius-pill)',
                                            backgroundColor: priorityCfg.bar,
                                          }}
                                        />
                                        {priorityCfg.label}
                                      </span>
                                    )}

                                    {task.dueDate && (
                                      <span
                                        className="td-tabular inline-flex items-center gap-1 border"
                                        style={{
                                          padding: '1px 6px',
                                          borderRadius: 'var(--td-radius-pill)',
                                          backgroundColor: overdue
                                            ? 'var(--td-overdue-bg)'
                                            : 'var(--td-chip-bg)',
                                          borderColor: overdue
                                            ? 'var(--td-overdue-border)'
                                            : 'var(--td-chip-border)',
                                          color: overdue
                                            ? 'var(--td-overdue-text)'
                                            : 'var(--td-text-muted)',
                                          fontSize: 'var(--td-text-11)',
                                          fontWeight: 'var(--td-weight-medium)',
                                        }}
                                      >
                                        <Clock size={10} strokeWidth={1.6} />
                                        {overdue ? 'Overdue · ' : ''}
                                        {formatDueDate(task.dueDate)}
                                      </span>
                                    )}

                                    {hasNote && (
                                      <span
                                        className="inline-flex items-center gap-1 border"
                                        style={{
                                          padding: '1px 6px',
                                          borderRadius: 'var(--td-radius-pill)',
                                          backgroundColor:
                                            'var(--td-accent-tint)',
                                          borderColor: 'transparent',
                                          color: 'var(--td-accent-text)',
                                          fontSize: 'var(--td-text-11)',
                                          fontWeight: 'var(--td-weight-medium)',
                                        }}
                                      >
                                        Note
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Inline Expandable Per-Task Note Editor */}
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  initial={{opacity: 0, height: 0}}
                                  animate={{opacity: 1, height: 'auto'}}
                                  exit={{opacity: 0, height: 0}}
                                  transition={{duration: 0.2, ease: TD_EASE}}
                                  className="overflow-hidden"
                                >
                                  <div
                                    className="pl-3.5 pr-3 pb-3 pt-2 border-t"
                                    style={{borderColor: 'var(--td-border)'}}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <textarea
                                      ref={noteTextareaRef}
                                      rows={3}
                                      value={noteDraft}
                                      onFocus={() => setIsNoteFocused(true)}
                                      onBlur={() => setIsNoteFocused(false)}
                                      onChange={(e) =>
                                        handleTaskNoteChange(
                                          task.id,
                                          e.target.value,
                                        )
                                      }
                                      placeholder="Add notes for this task..."
                                      aria-label={`Notes for ${task.title}`}
                                      className="td-input td-scroll w-full border outline-none resize-none select-text"
                                      style={{
                                        padding: 'var(--td-space-2)',
                                        borderRadius: 'var(--td-radius-control)',
                                        backgroundColor: 'var(--td-inset-bg)',
                                        borderColor: 'var(--td-border)',
                                        color: 'var(--td-text)',
                                        fontSize: 'var(--td-text-12)',
                                        lineHeight: '1.45',
                                      }}
                                    />
                                    <div className="flex items-center justify-between mt-1.5">
                                      <span
                                        style={{
                                          fontSize: 'var(--td-text-11)',
                                          color: 'var(--td-text-muted)',
                                        }}
                                      >
                                        {editedAgo
                                          ? `Edited ${editedAgo}`
                                          : 'Auto-saves 500ms after typing'}
                                      </span>
                                      <AnimatePresence>
                                        {noteSavedVisible && (
                                          <motion.span
                                            initial={{opacity: 0, y: 2}}
                                            animate={{opacity: 1, y: 0}}
                                            exit={{opacity: 0}}
                                            transition={{
                                              duration: 0.16,
                                              ease: TD_EASE,
                                            }}
                                            className="inline-flex items-center gap-1"
                                            style={{
                                              fontSize: 'var(--td-text-11)',
                                              color: 'var(--td-success-text)',
                                              fontWeight:
                                                'var(--td-weight-medium)',
                                            }}
                                          >
                                            <Check size={11} strokeWidth={1.75} />
                                            Saved
                                          </motion.span>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Collapsible Global Scratchpad Section at Bottom */}
      <div
        className="relative shrink-0 border-t"
        style={{borderColor: 'var(--td-border)'}}
      >
        <button
          type="button"
          onClick={() => setScratchpadOpen((prev) => !prev)}
          aria-expanded={scratchpadOpen}
          className="td-focus-ring w-full flex items-center justify-between cursor-pointer transition-colors hover:bg-white/[0.03]"
          style={{
            padding: 'var(--td-space-2) var(--td-space-3)',
            color: 'var(--td-text-muted)',
            fontSize: 'var(--td-text-12)',
            fontWeight: 'var(--td-weight-medium)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <NotebookPen size={13} strokeWidth={1.5} />
            <span>Scratchpad</span>
            {!scratchpadOpen && scratchDraft.trim().length > 0 && (
              <span
                className="truncate"
                style={{
                  maxWidth: '175px',
                  fontSize: 'var(--td-text-11)',
                  opacity: 0.7,
                }}
              >
                · {scratchDraft.trim()}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            {scratchpadOpen ? (
              <ChevronDown size={13} strokeWidth={1.5} />
            ) : (
              <ChevronRight size={13} strokeWidth={1.5} />
            )}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {scratchpadOpen && (
            <motion.div
              initial={{opacity: 0, height: 0}}
              animate={{opacity: 1, height: 'auto'}}
              exit={{opacity: 0, height: 0}}
              transition={{duration: 0.18, ease: TD_EASE}}
              className="overflow-hidden"
            >
              <div
                style={{
                  padding: '0 var(--td-space-3) var(--td-space-3)',
                }}
              >
                <textarea
                  rows={2}
                  value={scratchDraft}
                  onChange={(e) => handleScratchChange(e.target.value)}
                  placeholder="Jot something down..."
                  aria-label="Global scratchpad"
                  className="td-input td-scroll w-full border outline-none resize-none select-text"
                  style={{
                    padding: 'var(--td-space-2)',
                    borderRadius: 'var(--td-radius-control)',
                    backgroundColor: 'var(--td-inset-bg)',
                    borderColor: 'var(--td-border)',
                    color: 'var(--td-text)',
                    fontSize: 'var(--td-text-12)',
                    lineHeight: '1.45',
                  }}
                />
                <div className="flex justify-end mt-1 min-h-[14px]">
                  <AnimatePresence>
                    {scratchSavedVisible && (
                      <motion.span
                        initial={{opacity: 0}}
                        animate={{opacity: 1}}
                        exit={{opacity: 0}}
                        className="inline-flex items-center gap-1"
                        style={{
                          fontSize: 'var(--td-text-11)',
                          color: 'var(--td-success-text)',
                        }}
                      >
                        <Check size={11} strokeWidth={1.75} />
                        Auto-saved
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fixed Footer */}
      <div
        className="relative shrink-0 border-t flex items-center justify-between gap-2"
        style={{
          padding: 'var(--td-space-2) var(--td-space-3)',
          borderColor: 'var(--td-border)',
          borderBottomLeftRadius: 'var(--td-radius-popup)',
          borderBottomRightRadius: 'var(--td-radius-popup)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="whitespace-nowrap"
            style={{
              fontSize: 'var(--td-text-11)',
              color: 'var(--td-text-muted)',
            }}
          >
            + Add in app
          </span>
          <span
            aria-hidden="true"
            style={{fontSize: 'var(--td-text-11)', color: 'var(--td-text-muted)'}}
          >
            ·
          </span>
          <span
            className="whitespace-nowrap"
            style={{
              fontSize: 'var(--td-text-11)',
              color: 'var(--td-text-muted)',
            }}
          >
            Esc to close
          </span>
        </div>

        <motion.button
          type="button"
          whileHover={{y: -1}}
          whileTap={{scale: 0.97}}
          transition={{duration: 0.15, ease: TD_EASE}}
          onClick={onOpenFullApp}
          className="td-focus-ring inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:bg-white/5"
          style={{
            height: '28px',
            padding: '0 var(--td-space-2)',
            borderRadius: 'var(--td-radius-control)',
            color: 'var(--td-accent-text)',
            fontSize: 'var(--td-text-12)',
            fontWeight: 'var(--td-weight-medium)',
          }}
        >
          <span>Open Full App</span>
          <ArrowUpRight size={13} strokeWidth={1.5} />
        </motion.button>
      </div>
    </motion.div>
  );
}
