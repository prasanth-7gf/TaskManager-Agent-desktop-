import type {
  AppSettings,
  AppState,
  CreateTaskPayload,
  PopupMeta,
  ResolvedTheme,
  Task,
  ThemePreference,
  UpdateTaskPayload,
  WidgetPosition,
} from '../types/todo';

const STORAGE_KEY = 'taskdot_local_state_v1';

export const getTodayISO = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const addDaysISO = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const isOverdueDate = (
  dueDate: string | null,
  completed: boolean,
): boolean => {
  if (!dueDate || completed) return false;
  return dueDate < getTodayISO();
};

export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

export const formatRelativeTime = (iso: string | null): string | null => {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return null;
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 45) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'yesterday';
  return `${diffDays} days ago`;
};

/**
 * Safely migrates legacy Task objects so existing saved tasks
 * receive default notes ("") and notesUpdatedAt without data loss.
 */
export const migrateTask = (raw: Partial<Task>): Task => {
  const now = new Date().toISOString();
  const notes = typeof raw.notes === 'string' ? raw.notes : '';
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : now;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt;
  const notesUpdatedAt =
    raw.notesUpdatedAt !== undefined
      ? raw.notesUpdatedAt
      : notes.trim().length > 0
        ? updatedAt
        : null;

  return {
    id: typeof raw.id === 'string' ? raw.id : `task-${Date.now()}`,
    title: typeof raw.title === 'string' ? raw.title : 'Untitled task',
    completed: Boolean(raw.completed),
    priority:
      raw.priority === 'low' ||
      raw.priority === 'medium' ||
      raw.priority === 'high'
        ? raw.priority
        : null,
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : null,
    notes,
    notesUpdatedAt,
    createdAt,
    updatedAt,
  };
};

const createSeedState = (): AppState => {
  const now = new Date().toISOString();
  return {
    tasks: [
      {
        id: 't-1',
        title: 'Finalize Q4 product roadmap milestones',
        completed: false,
        priority: 'high',
        dueDate: addDaysISO(-1),
        notes:
          '- Align design review slots with engineering leads\n- Share doc: https://linear.app',
        notesUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't-2',
        title: 'Send revised onboarding copy to team',
        completed: false,
        priority: 'medium',
        dueDate: getTodayISO(),
        notes: 'Keep empty-state hints concise and scannable.',
        notesUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't-3',
        title: 'Prepare release notes for v1.1',
        completed: false,
        priority: 'low',
        dueDate: addDaysISO(2),
        notes: '',
        notesUpdatedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't-4',
        title: 'Review pull request for keyboard shortcuts',
        completed: true,
        priority: 'medium',
        dueDate: getTodayISO(),
        notes: 'Verified Enter quick-add and Esc popup dismissal.',
        notesUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ],
    scratchpad: 'Call Alex at 4:30 PM about Windows installer signing.',
    settings: {
      theme: 'system',
      widgetEmoji: '✅',
      showWidget: true,
      launchOnStartup: false,
    },
    widgetPosition: null,
  };
};

const readLocalState = (): AppState => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createSeedState();
    return {
      tasks: Array.isArray(parsed.tasks)
        ? parsed.tasks.map((t) => migrateTask(t))
        : defaults.tasks,
      scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : '',
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      widgetPosition: parsed.widgetPosition ?? null,
    };
  } catch {
    return createSeedState();
  }
};

const writeLocalState = (state: AppState): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted iframe contexts
  }
};

const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

export const resolveTheme = (pref: ThemePreference): ResolvedTheme => {
  if (pref === 'dark' || pref === 'light') {
    return pref;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';
  }
  return 'dark';
};

export const isElectronRuntime = (): boolean =>
  typeof window !== 'undefined' && Boolean(window.taskdotAPI);

export const sanitizeExternalUrl = (rawUrl: string): string | null => {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
};

type Listener = (state: AppState) => void;

class BrowserSimulatorStore {
  private state: AppState = readLocalState();
  private listeners = new Set<Listener>();

  getState(): AppState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private commit(next: AppState): AppState {
    this.state = next;
    writeLocalState(next);
    this.listeners.forEach((fn) => fn(next));
    return next;
  }

  createTask(payload: CreateTaskPayload): AppState {
    const trimmed = payload.title.trim();
    if (!trimmed) return this.state;
    const now = new Date().toISOString();
    const notes = typeof payload.notes === 'string' ? payload.notes : '';
    const newTask: Task = {
      id: generateId(),
      title: trimmed,
      completed: false,
      priority: payload.priority ?? null,
      dueDate: payload.dueDate ?? null,
      notes,
      notesUpdatedAt: notes.trim().length > 0 ? now : null,
      createdAt: now,
      updatedAt: now,
    };
    return this.commit({
      ...this.state,
      tasks: [newTask, ...this.state.tasks],
    });
  }

  updateTask(payload: UpdateTaskPayload): AppState {
    const now = new Date().toISOString();
    const tasks = this.state.tasks.map((task) => {
      if (task.id !== payload.id) return task;
      const notesChanged =
        payload.notes !== undefined && payload.notes !== task.notes;
      return {
        ...task,
        title:
          payload.title !== undefined
            ? payload.title.trim() || task.title
            : task.title,
        completed:
          payload.completed !== undefined ? payload.completed : task.completed,
        priority:
          payload.priority !== undefined ? payload.priority : task.priority,
        dueDate: payload.dueDate !== undefined ? payload.dueDate : task.dueDate,
        notes: payload.notes !== undefined ? payload.notes : task.notes,
        notesUpdatedAt: notesChanged ? now : task.notesUpdatedAt,
        updatedAt: now,
      };
    });
    return this.commit({ ...this.state, tasks });
  }

  toggleTask(id: string): AppState {
    const now = new Date().toISOString();
    // Preserve task.notes and task.notesUpdatedAt untouched on completion toggle
    const tasks = this.state.tasks.map((task) =>
      task.id === id
        ? { ...task, completed: !task.completed, updatedAt: now }
        : task,
    );
    return this.commit({ ...this.state, tasks });
  }

  deleteTask(id: string): AppState {
    const tasks = this.state.tasks.filter((task) => task.id !== id);
    return this.commit({ ...this.state, tasks });
  }

  updateScratchpad(scratchpad: string): AppState {
    return this.commit({ ...this.state, scratchpad });
  }

  updateSettings(partial: Partial<AppSettings>): AppState {
    return this.commit({
      ...this.state,
      settings: {
        ...this.state.settings,
        ...partial,
      },
    });
  }

  setWidgetPosition(pos: WidgetPosition): AppState {
    return this.commit({ ...this.state, widgetPosition: pos });
  }
}

export const browserStore = new BrowserSimulatorStore();

/**
 * Unified TaskDot Bridge: routes to Electron IPC in desktop builds
 * and seamlessly falls back to browserStore in the live web preview.
 */
export const taskdotBridge = {
  async getState(): Promise<AppState> {
    if (window.taskdotAPI) {
      const raw = await window.taskdotAPI.getState();
      return {
        ...raw,
        tasks: raw.tasks.map((t) => migrateTask(t)),
      };
    }
    return browserStore.getState();
  },

  subscribe(callback: (state: AppState) => void): () => void {
    if (window.taskdotAPI) {
      return window.taskdotAPI.onStateChanged((raw) => {
        callback({
          ...raw,
          tasks: raw.tasks.map((t) => migrateTask(t)),
        });
      });
    }
    return browserStore.subscribe(callback);
  },

  async createTask(payload: CreateTaskPayload): Promise<AppState> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.createTask(payload);
    }
    return browserStore.createTask(payload);
  },

  async updateTask(payload: UpdateTaskPayload): Promise<AppState> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.updateTask(payload);
    }
    return browserStore.updateTask(payload);
  },

  async toggleTask(id: string): Promise<AppState> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.toggleTask(id);
    }
    return browserStore.toggleTask(id);
  },

  async deleteTask(id: string): Promise<AppState> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.deleteTask(id);
    }
    return browserStore.deleteTask(id);
  },

  async updateScratchpad(scratchpad: string): Promise<AppState> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.updateScratchpad(scratchpad);
    }
    return browserStore.updateScratchpad(scratchpad);
  },

  async updateSettings(settings: Partial<AppSettings>): Promise<AppState> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.updateSettings(settings);
    }
    return browserStore.updateSettings(settings);
  },

  openMainWindow(): void {
    window.taskdotAPI?.openMainWindow();
  },

  async openExternal(url: string): Promise<void> {
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) return;
    if (window.taskdotAPI) {
      await window.taskdotAPI.openExternal(safeUrl);
    }
  },

  closePopup(): void {
    window.taskdotAPI?.closePopup();
  },

  togglePopup(): void {
    window.taskdotAPI?.togglePopup();
  },

  moveWidgetBy(dx: number, dy: number): void {
    window.taskdotAPI?.moveWidgetBy(dx, dy);
  },

  async commitWidgetPosition(): Promise<void> {
    if (window.taskdotAPI) {
      await window.taskdotAPI.commitWidgetPosition();
    }
  },

  setWidgetInteractive(interactive: boolean): void {
    window.taskdotAPI?.setWidgetInteractive(interactive);
  },

  async getPopupMeta(): Promise<PopupMeta> {
    if (window.taskdotAPI) {
      return window.taskdotAPI.getPopupMeta();
    }
    return { side: 'left', caretOffsetY: 38 };
  },
};
