import {MotionConfig} from 'motion/react';
import {useEffect, useMemo, useState} from 'react';
import {
  isElectronRuntime,
  resolveTheme,
  taskdotBridge,
} from './bridge/taskdotBridge';
import {DesktopSimulator} from './components/DesktopSimulator';
import {MainApp} from './components/MainApp';
import {PopupPanel} from './components/PopupPanel';
import {WidgetIcon} from './components/WidgetIcon';
import type {
  AppSettings,
  AppState,
  CreateTaskPayload,
  PopupMeta,
  ResolvedTheme,
  UpdateTaskPayload,
  WindowRole,
} from './types/todo';

const getWindowRole = (): WindowRole | 'simulator' => {
  const params = new URLSearchParams(window.location.search);
  const role = params.get('window');
  if (role === 'widget' || role === 'popup' || role === 'main') {
    return role;
  }
  return isElectronRuntime() ? 'main' : 'simulator';
};

const EMPTY_STATE: AppState = {
  tasks: [],
  scratchpad: '',
  settings: {
    theme: 'system',
    widgetEmoji: '✅',
    showWidget: true,
    launchOnStartup: false,
  },
  widgetPosition: null,
};

export default function App() {
  const role = useMemo(() => getWindowRole(), []);
  const [state, setState] = useState<AppState | null>(null);
  const [popupMeta, setPopupMeta] = useState<PopupMeta>({
    side: 'left',
    caretOffsetY: 54,
  });
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    resolveTheme('system'),
  );

  // Sync transparent document class for Electron Widget & Popup windows
  useEffect(() => {
    if (role === 'widget' || role === 'popup') {
      document.documentElement.classList.add('td-transparent-window');
    } else {
      document.documentElement.classList.remove('td-transparent-window');
    }
  }, [role]);

  // Listen to OS dark/light preference changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => setSystemTheme(mq.matches ? 'light' : 'dark');
    handler();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Load initial state and subscribe to real-time IPC / simulator updates
  useEffect(() => {
    let active = true;
    taskdotBridge.getState().then((initial) => {
      if (active) setState(initial);
    });
    const unsubState = taskdotBridge.subscribe((next) => {
      setState(next);
    });

    let unsubPopupMeta: (() => void) | undefined;
    if (role === 'popup' && window.taskdotAPI) {
      window.taskdotAPI.getPopupMeta().then(setPopupMeta).catch(() => {});
      unsubPopupMeta = window.taskdotAPI.onPopupMetaChanged(setPopupMeta);
    }

    return () => {
      active = false;
      unsubState();
      unsubPopupMeta?.();
    };
  }, [role]);

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (!state) return systemTheme;
    if (state.settings.theme === 'system') return systemTheme;
    return state.settings.theme;
  }, [state, systemTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  const isLoading = state === null;
  const activeState = state ?? EMPTY_STATE;
  const pendingCount = activeState.tasks.filter((t) => !t.completed).length;

  const handleAddTask = (payload: CreateTaskPayload) => {
    taskdotBridge.createTask(payload).then(setState);
  };

  const handleToggleTask = (id: string) => {
    taskdotBridge.toggleTask(id).then(setState);
  };

  const handleUpdateTask = (payload: UpdateTaskPayload) => {
    taskdotBridge.updateTask(payload).then(setState);
  };

  const handleDeleteTask = (id: string) => {
    taskdotBridge.deleteTask(id).then(setState);
  };

  const handleUpdateScratchpad = (scratchpad: string) => {
    taskdotBridge.updateScratchpad(scratchpad).then(setState);
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    taskdotBridge.updateSettings(partial).then(setState);
  };

  return (
    <MotionConfig reducedMotion="user">
      {role === 'widget' && !isLoading && (
        <WidgetIcon
          emoji={activeState.settings.widgetEmoji}
          pendingCount={pendingCount}
          totalCount={activeState.tasks.length}
          onTogglePopup={() => taskdotBridge.togglePopup()}
          onMoveBy={(dx, dy) => taskdotBridge.moveWidgetBy(dx, dy)}
          onCommitPosition={() => taskdotBridge.commitWidgetPosition()}
          onSetInteractive={(interactive) =>
            taskdotBridge.setWidgetInteractive(interactive)
          }
        />
      )}

      {role === 'popup' && (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{padding: '12px'}}
        >
          <PopupPanel
            tasks={activeState.tasks}
            scratchpad={activeState.scratchpad}
            meta={popupMeta}
            isLoading={isLoading}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onUpdateScratchpad={handleUpdateScratchpad}
            onOpenFullApp={() => taskdotBridge.openMainWindow()}
            onClose={() => taskdotBridge.closePopup()}
          />
        </div>
      )}

      {role === 'main' && (
        <div className="w-screen h-screen overflow-hidden">
          <MainApp
            state={activeState}
            resolvedTheme={resolvedTheme}
            isLoading={isLoading}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onUpdateSettings={handleUpdateSettings}
          />
        </div>
      )}

      {role === 'simulator' && (
        <DesktopSimulator
          state={activeState}
          resolvedTheme={resolvedTheme}
          isLoading={isLoading}
          onAddTask={handleAddTask}
          onToggleTask={handleToggleTask}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onUpdateScratchpad={handleUpdateScratchpad}
          onUpdateSettings={handleUpdateSettings}
        />
      )}
    </MotionConfig>
  );
}
