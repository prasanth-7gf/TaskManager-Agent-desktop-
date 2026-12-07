export type Priority = 'low' | 'medium' | 'high';

export type FilterTab = 'all' | 'pending' | 'completed';

export type PopupTab = 'today' | 'upcoming' | 'done';

export type ThemePreference = 'system' | 'dark' | 'light';

export type ResolvedTheme = 'dark' | 'light';

export type PopupSide = 'left' | 'right';

export type WindowRole = 'main' | 'widget' | 'popup';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority | null;
  dueDate: string | null; // YYYY-MM-DD
  notes: string;
  notesUpdatedAt: string | null; // ISO timestamp for per-task note edits
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  theme: ThemePreference;
  widgetEmoji: string;
  showWidget: boolean;
  launchOnStartup: boolean;
}

export interface WidgetPosition {
  x: number;
  y: number;
}

export interface AppState {
  tasks: Task[];
  scratchpad: string;
  settings: AppSettings;
  widgetPosition: WidgetPosition | null;
}

export interface CreateTaskPayload {
  title: string;
  priority?: Priority | null;
  dueDate?: string | null;
  notes?: string;
}

export interface UpdateTaskPayload {
  id: string;
  title?: string;
  completed?: boolean;
  priority?: Priority | null;
  dueDate?: string | null;
  notes?: string;
}

export interface PopupMeta {
  side: PopupSide;
  caretOffsetY: number; // px from top of popup to center of widget orb
}

export interface TaskDotElectronAPI {
  getState: () => Promise<AppState>;
  createTask: (payload: CreateTaskPayload) => Promise<AppState>;
  updateTask: (payload: UpdateTaskPayload) => Promise<AppState>;
  deleteTask: (id: string) => Promise<AppState>;
  toggleTask: (id: string) => Promise<AppState>;
  updateScratchpad: (scratchpad: string) => Promise<AppState>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<AppState>;
  moveWidgetBy: (dx: number, dy: number) => void;
  commitWidgetPosition: () => Promise<void>;
  setWidgetInteractive: (interactive: boolean) => void;
  togglePopup: () => void;
  closePopup: () => void;
  openMainWindow: () => void;
  openExternal: (url: string) => Promise<void>;
  minimizeMainWindow: () => void;
  toggleMaximizeMainWindow: () => void;
  closeMainWindowToTray: () => void;
  isMainWindowMaximized: () => Promise<boolean>;
  getPopupMeta: () => Promise<PopupMeta>;
  installUpdate?: () => void;
  onUpdateReady?: (callback: (version?: string) => void) => () => void;
  onStateChanged: (callback: (state: AppState) => void) => () => void;
  onPopupMetaChanged: (callback: (meta: PopupMeta) => void) => () => void;
  onMaximizeChanged: (callback: (isMaximized: boolean) => void) => () => void;
}

declare global {
  interface Window {
    taskdotAPI?: TaskDotElectronAPI;
  }
}
