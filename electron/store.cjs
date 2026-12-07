const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const todayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Safely migrates legacy saved tasks in taskdot-data.json so missing
 * notes default to "" and notesUpdatedAt is preserved or initialized.
 */
const migrateTask = (raw) => {
  const now = new Date().toISOString();
  const notes = typeof raw?.notes === 'string' ? raw.notes : '';
  const createdAt = typeof raw?.createdAt === 'string' ? raw.createdAt : now;
  const updatedAt =
    typeof raw?.updatedAt === 'string' ? raw.updatedAt : createdAt;
  const notesUpdatedAt =
    raw?.notesUpdatedAt !== undefined
      ? raw.notesUpdatedAt
      : notes.trim().length > 0
        ? updatedAt
        : null;

  return {
    id: typeof raw?.id === 'string' ? raw.id : crypto.randomUUID(),
    title: typeof raw?.title === 'string' ? raw.title : 'Untitled task',
    completed: Boolean(raw?.completed),
    priority:
      raw?.priority === 'low' ||
      raw?.priority === 'medium' ||
      raw?.priority === 'high'
        ? raw.priority
        : null,
    dueDate: typeof raw?.dueDate === 'string' ? raw.dueDate : null,
    notes,
    notesUpdatedAt,
    createdAt,
    updatedAt,
  };
};

const createInitialState = () => {
  const now = new Date().toISOString();
  return {
    tasks: [
      {
        id: crypto.randomUUID(),
        title: 'Welcome to TaskDot — check me off or edit details',
        completed: false,
        priority: 'medium',
        dueDate: todayISO(),
        notes:
          '- Click the floating orb on your desktop to open the quick popup.\n- Click the note icon on any row to jot notes.',
        notesUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ],
    scratchpad: '',
    settings: {
      theme: 'system',
      widgetEmoji: '✅',
      showWidget: true,
      launchOnStartup: false,
    },
    widgetPosition: null,
  };
};

class TaskDotStore {
  constructor(userDataPath) {
    this.filePath = path.join(userDataPath, 'taskdot-data.json');
    this.state = this.load();
  }

  load() {
    const fallback = createInitialState();
    try {
      if (!fs.existsSync(this.filePath)) {
        this.writeAtomic(fallback);
        return fallback;
      }
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);

      // Detect whether any task requires schema migration
      let needsMigration = false;
      const tasks = Array.isArray(parsed.tasks)
        ? parsed.tasks.map((t) => {
            if (typeof t?.notes !== 'string' || t?.notesUpdatedAt === undefined) {
              needsMigration = true;
            }
            return migrateTask(t);
          })
        : fallback.tasks;

      const migrated = {
        tasks,
        scratchpad:
          typeof parsed.scratchpad === 'string' ? parsed.scratchpad : '',
        settings: {
          ...fallback.settings,
          ...(parsed.settings || {}),
        },
        widgetPosition: parsed.widgetPosition || null,
      };

      if (needsMigration) {
        this.writeAtomic(migrated);
      }
      return migrated;
    } catch (err) {
      console.error('[TaskDot] Failed to load store, resetting safely:', err);
      return fallback;
    }
  }

  writeAtomic(nextState) {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {recursive: true});
    }
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(nextState, null, 2), 'utf8');
    fs.renameSync(tempPath, this.filePath);
  }

  commit(nextState) {
    this.state = nextState;
    this.writeAtomic(nextState);
    return this.state;
  }

  getState() {
    return this.state;
  }

  createTask(payload) {
    const title = typeof payload?.title === 'string' ? payload.title.trim() : '';
    if (!title) return this.state;
    const now = new Date().toISOString();
    const notes = typeof payload.notes === 'string' ? payload.notes : '';
    const task = {
      id: crypto.randomUUID(),
      title,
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
      tasks: [task, ...this.state.tasks],
    });
  }

  updateTask(payload) {
    if (!payload?.id) return this.state;
    const now = new Date().toISOString();
    const tasks = this.state.tasks.map((task) => {
      if (task.id !== payload.id) return task;
      const nextNotes =
        payload.notes !== undefined ? String(payload.notes) : task.notes;
      const notesChanged =
        payload.notes !== undefined && nextNotes !== task.notes;
      return {
        ...task,
        title:
          payload.title !== undefined
            ? String(payload.title).trim() || task.title
            : task.title,
        completed:
          payload.completed !== undefined
            ? Boolean(payload.completed)
            : task.completed,
        priority:
          payload.priority !== undefined ? payload.priority : task.priority,
        dueDate: payload.dueDate !== undefined ? payload.dueDate : task.dueDate,
        notes: nextNotes,
        notesUpdatedAt: notesChanged ? now : task.notesUpdatedAt,
        updatedAt: now,
      };
    });
    return this.commit({...this.state, tasks});
  }

  toggleTask(id) {
    const now = new Date().toISOString();
    // Explicitly preserve notes and notesUpdatedAt on completion toggle
    const tasks = this.state.tasks.map((task) =>
      task.id === id
        ? {...task, completed: !task.completed, updatedAt: now}
        : task,
    );
    return this.commit({...this.state, tasks});
  }

  deleteTask(id) {
    const tasks = this.state.tasks.filter((task) => task.id !== id);
    return this.commit({...this.state, tasks});
  }

  updateScratchpad(scratchpad) {
    return this.commit({
      ...this.state,
      scratchpad: typeof scratchpad === 'string' ? scratchpad : '',
    });
  }

  updateSettings(partial) {
    return this.commit({
      ...this.state,
      settings: {
        ...this.state.settings,
        ...(partial || {}),
      },
    });
  }

  setWidgetPosition(widgetPosition) {
    return this.commit({
      ...this.state,
      widgetPosition,
    });
  }
}

module.exports = {TaskDotStore};
