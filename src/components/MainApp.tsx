import {
  CheckCircle2,
  CircleDot,
  Copy,
  ListTodo,
  Minus,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings as SettingsIcon,
  Square,
  Sun,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useMemo, useState} from 'react';
import {getGreeting, isElectronRuntime} from '../bridge/taskdotBridge';
import type {
  AppSettings,
  AppState,
  CreateTaskPayload,
  FilterTab,
  ResolvedTheme,
  UpdateTaskPayload,
} from '../types/todo';
import {SegmentedControl, TD_EASE, Tooltip} from './CustomControls';
import {ProgressRing} from './ProgressRing';
import {Settings} from './Settings';
import {TaskDetailPanel} from './TaskDetailPanel';
import {TaskForm} from './TaskForm';
import {TaskList} from './TaskList';

interface MainAppProps {
  state: AppState;
  resolvedTheme: ResolvedTheme;
  isLoading?: boolean;
  onAddTask: (payload: CreateTaskPayload) => void;
  onToggleTask: (id: string) => void;
  onUpdateTask: (payload: UpdateTaskPayload) => void;
  onDeleteTask: (id: string) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onPreviewMinimize?: () => void;
  onPreviewCloseToTray?: () => void;
}

export function MainApp({
  state,
  resolvedTheme,
  isLoading = false,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateSettings,
  onPreviewMinimize,
  onPreviewCloseToTray,
}: MainAppProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [updateReadyVersion, setUpdateReadyVersion] = useState<string | null>(
    null,
  );

  const inElectron = isElectronRuntime();

  useEffect(() => {
    if (!window.taskdotAPI) return;
    window.taskdotAPI
      .isMainWindowMaximized()
      .then(setIsMaximized)
      .catch(() => {});
    const unsubMax = window.taskdotAPI.onMaximizeChanged(setIsMaximized);
    const unsubUpdate = window.taskdotAPI.onUpdateReady?.((ver) => {
      setUpdateReadyVersion(ver || 'new');
    });
    return () => {
      unsubMax();
      unsubUpdate?.();
    };
  }, []);

  const counts = useMemo(() => {
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    return {total, pending, completed};
  }, [state.tasks]);

  // Filter by tab AND search query (matching task title or per-task notes)
  const filteredTasks = useMemo(() => {
    const byTab =
      filter === 'pending'
        ? state.tasks.filter((t) => !t.completed)
        : filter === 'completed'
          ? state.tasks.filter((t) => t.completed)
          : state.tasks;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byTab;

    return byTab.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q),
    );
  }, [state.tasks, filter, searchQuery]);

  const selectedTask = useMemo(
    () => state.tasks.find((t) => t.id === selectedTaskId) ?? null,
    [state.tasks, selectedTaskId],
  );

  const completionPercent =
    counts.total === 0 ? 0 : Math.round((counts.completed / counts.total) * 100);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    [],
  );

  const handleThemeQuickToggle = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    onUpdateSettings({theme: next});
  };

  const handleMinimize = () => {
    if (inElectron) {
      window.taskdotAPI?.minimizeMainWindow();
    } else {
      onPreviewMinimize?.();
    }
  };

  const handleMaximize = () => {
    if (inElectron) {
      window.taskdotAPI?.toggleMaximizeMainWindow();
    } else {
      setIsMaximized((prev) => !prev);
    }
  };

  const handleClose = () => {
    if (inElectron) {
      window.taskdotAPI?.closeMainWindowToTray();
    } else {
      onPreviewCloseToTray?.();
    }
  };

  const handleDeleteTask = (id: string) => {
    if (selectedTaskId === id) {
      setSelectedTaskId(null);
    }
    onDeleteTask(id);
  };

  const navItems: Array<{
    id: FilterTab;
    label: string;
    count: number;
    icon: typeof ListTodo;
  }> = [
    {id: 'all', label: 'All tasks', count: counts.total, icon: ListTodo},
    {id: 'pending', label: 'Pending', count: counts.pending, icon: CircleDot},
    {
      id: 'completed',
      label: 'Completed',
      count: counts.completed,
      icon: CheckCircle2,
    },
  ];

  return (
    <div
      className="td-theme-surface flex flex-col h-full w-full overflow-hidden border"
      style={{
        backgroundColor: 'var(--td-bg)',
        borderColor: 'var(--td-border)',
        color: 'var(--td-text)',
        borderRadius: inElectron && isMaximized ? '0px' : 'var(--td-radius-card)',
        boxShadow: inElectron ? 'none' : 'var(--td-shadow-popup)',
      }}
    >
      {/* Custom Frameless Windows 11 Title Bar */}
      <header
        className="td-drag-region flex items-center justify-between shrink-0 border-b select-none"
        style={{
          height: '38px',
          paddingLeft: 'var(--td-space-3)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border)',
        }}
      >
        <div className="flex items-center gap-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="td-mark-grad" x1="0" y1="0" x2="16" y2="16">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
            <rect width="16" height="16" rx="5" fill="url(#td-mark-grad)" />
            <path
              d="M4.75 8.25L7 10.5L11.25 5.75"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span
            style={{
              fontSize: 'var(--td-text-12)',
              fontWeight: 'var(--td-weight-semibold)',
              color: 'var(--td-text)',
            }}
          >
            TaskDot
          </span>
        </div>

        {/* Windows 11 Caption Buttons */}
        <div className="td-no-drag flex items-center h-full">
          <button
            type="button"
            onClick={handleMinimize}
            aria-label="Minimize window"
            title="Minimize"
            className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10"
            style={{
              width: '44px',
              height: '100%',
              color: 'var(--td-text-muted)',
            }}
          >
            <Minus size={14} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={handleMaximize}
            aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
            title={isMaximized ? 'Restore' : 'Maximize'}
            className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10"
            style={{
              width: '44px',
              height: '100%',
              color: 'var(--td-text-muted)',
            }}
          >
            {isMaximized ? (
              <Copy size={12} strokeWidth={1.5} />
            ) : (
              <Square size={12} strokeWidth={1.5} />
            )}
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close to tray"
            title="Minimize to system tray"
            className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-[#E81123] hover:text-white"
            style={{
              width: '44px',
              height: '100%',
              color: 'var(--td-text-muted)',
            }}
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>
      </header>

      {/* Optional Auto-Update Notice (only visible when an update finishes downloading) */}
      {updateReadyVersion && (
        <div
          className="flex items-center justify-between gap-3 shrink-0 border-b"
          style={{
            padding: '6px var(--td-space-4)',
            backgroundColor: 'var(--td-accent-tint)',
            borderColor: 'var(--td-border)',
            fontSize: 'var(--td-text-12)',
            color: 'var(--td-text)',
          }}
        >
          <span>Update ready — restart to install</span>
          <button
            type="button"
            onClick={() => window.taskdotAPI?.installUpdate?.()}
            className="td-focus-ring cursor-pointer"
            style={{
              padding: '3px var(--td-space-2)',
              borderRadius: '6px',
              background: 'var(--td-accent-gradient)',
              color: 'var(--td-text-on-accent)',
              fontSize: 'var(--td-text-11)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          >
            Restart now
          </button>
        </div>
      )}

      {/* Body: Collapsible Sidebar + Main Workspace + Right-Side Task Detail Panel */}
      <div className="relative flex flex-1 min-h-0">
        <motion.aside
          animate={{width: sidebarCollapsed ? 64 : 210}}
          transition={{duration: 0.2, ease: TD_EASE}}
          className="td-theme-surface flex flex-col justify-between shrink-0 border-r overflow-hidden"
          style={{
            backgroundColor: 'var(--td-surface)',
            borderColor: 'var(--td-border)',
            padding: 'var(--td-space-3)',
          }}
        >
          <div className="space-y-2">
            <div
              className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} mb-2`}
            >
              {!sidebarCollapsed && (
                <span
                  style={{
                    fontSize: 'var(--td-text-11)',
                    fontWeight: 'var(--td-weight-semibold)',
                    color: 'var(--td-text-muted)',
                    paddingLeft: 'var(--td-space-2)',
                  }}
                >
                  Workspace
                </span>
              )}
              <Tooltip
                label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                side="bottom"
              >
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((prev) => !prev)}
                  aria-label={
                    sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
                  }
                  className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors"
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: 'var(--td-radius-control)',
                    color: 'var(--td-text-muted)',
                  }}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen size={15} strokeWidth={1.5} />
                  ) : (
                    <PanelLeftClose size={15} strokeWidth={1.5} />
                  )}
                </button>
              </Tooltip>
            </div>

            <nav className="space-y-1" aria-label="Task filters">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = !showSettings && filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowSettings(false);
                      setFilter(item.id);
                    }}
                    title={sidebarCollapsed ? item.label : undefined}
                    className="td-focus-ring w-full flex items-center justify-between cursor-pointer transition-colors"
                    style={{
                      height: '36px',
                      padding: sidebarCollapsed ? '0' : '0 var(--td-space-2)',
                      justifyContent: sidebarCollapsed
                        ? 'center'
                        : 'space-between',
                      borderRadius: 'var(--td-radius-control)',
                      backgroundColor: active
                        ? 'var(--td-accent-tint)'
                        : 'transparent',
                      color: active
                        ? 'var(--td-accent-text)'
                        : 'var(--td-text-muted)',
                      fontSize: 'var(--td-text-13)',
                      fontWeight: active
                        ? 'var(--td-weight-semibold)'
                        : 'var(--td-weight-medium)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon size={16} strokeWidth={1.5} className="shrink-0" />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {!sidebarCollapsed && (
                      <span
                        className="td-tabular"
                        style={{
                          fontSize: 'var(--td-text-11)',
                          color: active
                            ? 'var(--td-accent-text)'
                            : 'var(--td-text-muted)',
                        }}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div
            className="space-y-1 pt-3 border-t"
            style={{borderColor: 'var(--td-border)'}}
          >
            <button
              type="button"
              onClick={handleThemeQuickToggle}
              title={
                resolvedTheme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              className="td-focus-ring w-full flex items-center cursor-pointer transition-colors"
              style={{
                height: '36px',
                padding: sidebarCollapsed ? '0' : '0 var(--td-space-2)',
                justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                gap: 'var(--td-space-2)',
                borderRadius: 'var(--td-radius-control)',
                color: 'var(--td-text-muted)',
                fontSize: 'var(--td-text-13)',
                fontWeight: 'var(--td-weight-medium)',
              }}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={16} strokeWidth={1.5} className="shrink-0" />
              ) : (
                <Moon size={16} strokeWidth={1.5} className="shrink-0" />
              )}
              {!sidebarCollapsed && (
                <span className="whitespace-nowrap">
                  {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              title={sidebarCollapsed ? 'Settings' : undefined}
              className="td-focus-ring w-full flex items-center cursor-pointer transition-colors"
              style={{
                height: '36px',
                padding: sidebarCollapsed ? '0' : '0 var(--td-space-2)',
                justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                gap: 'var(--td-space-2)',
                borderRadius: 'var(--td-radius-control)',
                backgroundColor: showSettings
                  ? 'var(--td-accent-tint)'
                  : 'transparent',
                color: showSettings
                  ? 'var(--td-accent-text)'
                  : 'var(--td-text-muted)',
                fontSize: 'var(--td-text-13)',
                fontWeight: showSettings
                  ? 'var(--td-weight-semibold)'
                  : 'var(--td-weight-medium)',
              }}
            >
              <SettingsIcon size={16} strokeWidth={1.5} className="shrink-0" />
              {!sidebarCollapsed && <span>Settings</span>}
            </button>
          </div>
        </motion.aside>

        {/* Main Scrollable Canvas */}
        <main
          className="td-scroll flex-1 min-w-0"
          style={{padding: 'var(--td-space-6)'}}
        >
          <div className="mx-auto" style={{maxWidth: '640px'}}>
            <AnimatePresence mode="wait">
              {showSettings ? (
                <Settings
                  key="settings-view"
                  settings={state.settings}
                  onUpdateSettings={onUpdateSettings}
                  onClose={() => setShowSettings(false)}
                />
              ) : (
                <motion.div
                  key="tasks-view"
                  initial={{opacity: 0, y: 6}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.18, ease: TD_EASE}}
                  className="space-y-5"
                >
                  {/* Subtle Gradient Header + Greeting + Completion Ring */}
                  <div
                    className="border space-y-3"
                    style={{
                      padding: 'var(--td-space-4)',
                      borderRadius: 'var(--td-radius-card)',
                      background: 'var(--td-main-header-tint)',
                      backgroundColor: 'var(--td-surface)',
                      borderColor: 'var(--td-border)',
                      boxShadow: 'var(--td-inner-highlight)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h1
                          className="td-heading"
                          style={{
                            margin: 0,
                            fontSize: 'var(--td-text-28)',
                            fontWeight: 'var(--td-weight-semibold)',
                            lineHeight: '34px',
                            color: 'var(--td-text)',
                          }}
                        >
                          {getGreeting()}
                        </h1>
                        <p
                          className="td-tabular"
                          style={{
                            marginTop: 'var(--td-space-1)',
                            marginBottom: 0,
                            fontSize: 'var(--td-text-13)',
                            color: 'var(--td-text-muted)',
                          }}
                        >
                          {todayFormatted} ·{' '}
                          <span style={{color: 'var(--td-text)'}}>
                            {counts.completed}
                          </span>{' '}
                          of {counts.total} done
                        </p>
                      </div>

                      <ProgressRing
                        completed={counts.completed}
                        total={counts.total}
                        size={34}
                        withGlow
                      />
                    </div>

                    <div
                      className="w-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={completionPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Task completion progress"
                      style={{
                        height: '4px',
                        borderRadius: 'var(--td-radius-pill)',
                        backgroundColor: 'var(--td-surface-hover)',
                      }}
                    >
                      <motion.div
                        initial={false}
                        animate={{width: `${completionPercent}%`}}
                        transition={{duration: 0.25, ease: TD_EASE}}
                        style={{
                          height: '100%',
                          borderRadius: 'var(--td-radius-pill)',
                          background: 'var(--td-accent-gradient)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Top Search Box (searches titles & notes) */}
                  <div className="relative flex items-center">
                    <Search
                      size={15}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="absolute left-3 pointer-events-none"
                      style={{color: 'var(--td-text-muted)'}}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setSearchQuery('');
                      }}
                      placeholder="Search tasks and notes..."
                      aria-label="Search tasks and notes"
                      className="td-input w-full border outline-none"
                      style={{
                        height: '36px',
                        paddingLeft: '36px',
                        paddingRight: searchQuery ? '34px' : '12px',
                        borderRadius: 'var(--td-radius-control)',
                        backgroundColor: 'var(--td-surface)',
                        borderColor: 'var(--td-border)',
                        color: 'var(--td-text)',
                        fontSize: 'var(--td-text-13)',
                      }}
                    />
                    {searchQuery && (
                      <Tooltip label="Clear search">
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="td-focus-ring absolute right-2 inline-flex items-center justify-center cursor-pointer"
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '6px',
                            color: 'var(--td-text-muted)',
                          }}
                        >
                          <X size={13} strokeWidth={1.5} />
                        </button>
                      </Tooltip>
                    )}
                  </div>

                  {/* Pinned Quick-Add TaskForm */}
                  <TaskForm onAddTask={onAddTask} />

                  {/* Segmented Filter Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SegmentedControl<FilterTab>
                      layoutId="main-filter-segment"
                      value={filter}
                      onChange={setFilter}
                      options={[
                        {value: 'all', label: 'All', count: counts.total},
                        {
                          value: 'pending',
                          label: 'Pending',
                          count: counts.pending,
                        },
                        {
                          value: 'completed',
                          label: 'Completed',
                          count: counts.completed,
                        },
                      ]}
                    />

                    {!selectedTask && state.tasks.length > 0 && (
                      <span
                        className="hidden sm:inline"
                        style={{
                          fontSize: 'var(--td-text-11)',
                          color: 'var(--td-text-muted)',
                        }}
                      >
                        Click a task to open full notes
                      </span>
                    )}
                  </div>

                  {/* Animated Task List */}
                  <TaskList
                    tasks={filteredTasks}
                    filter={filter}
                    searchQuery={searchQuery}
                    selectedTaskId={selectedTaskId}
                    isLoading={isLoading}
                    onSelect={(id) =>
                      setSelectedTaskId((prev) => (prev === id ? null : id))
                    }
                    onToggle={onToggleTask}
                    onUpdate={onUpdateTask}
                    onDelete={handleDeleteTask}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Right-Side Task Detail & Notes Editor Panel */}
        <AnimatePresence>
          {selectedTask && !showSettings && (
            <TaskDetailPanel
              key={selectedTask.id}
              task={selectedTask}
              onToggle={onToggleTask}
              onUpdate={onUpdateTask}
              onDelete={handleDeleteTask}
              onClose={() => setSelectedTaskId(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
