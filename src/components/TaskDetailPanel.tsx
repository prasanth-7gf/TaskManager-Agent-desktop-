import {Check, Clock, Trash2, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useRef, useState} from 'react';
import {formatRelativeTime, isOverdueDate} from '../bridge/taskdotBridge';
import type {Task, UpdateTaskPayload} from '../types/todo';
import {
  DatePickerButton,
  PriorityDropdown,
  TaskCheckbox,
  TD_EASE,
  Tooltip,
} from './CustomControls';
import {NoteRenderer} from './NoteRenderer';

interface TaskDetailPanelProps {
  task: Task;
  onToggle: (id: string) => void;
  onUpdate: (payload: UpdateTaskPayload) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function TaskDetailPanel({
  task,
  onToggle,
  onUpdate,
  onDelete,
  onClose,
}: TaskDetailPanelProps) {
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [notesDraft, setNotesDraft] = useState(task.notes);
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  const [savedVisible, setSavedVisible] = useState(false);
  const [, setTimeTick] = useState(0);

  const noteTimerRef = useRef<number | null>(null);
  const savedHideRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setTimeTick((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setTitleDraft(task.title);
  }, [task.id, task.title]);

  // Keep detail editor synced with IPC updates from the Popup when not actively typing
  useEffect(() => {
    if (!isNoteFocused) {
      setNotesDraft(task.notes);
    }
  }, [task.id, task.notes, isNoteFocused]);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
      if (savedHideRef.current) window.clearTimeout(savedHideRef.current);
    };
  }, []);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(task.title);
      return;
    }
    if (trimmed !== task.title) {
      onUpdate({id: task.id, title: trimmed});
    }
  };

  const handleNotesChange = (next: string) => {
    setNotesDraft(next);
    if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
    if (savedHideRef.current) window.clearTimeout(savedHideRef.current);

    noteTimerRef.current = window.setTimeout(() => {
      noteTimerRef.current = null;
      onUpdate({id: task.id, notes: next});
      setSavedVisible(true);
      savedHideRef.current = window.setTimeout(() => {
        setSavedVisible(false);
      }, 1600);
    }, 500);
  };

  const overdue = isOverdueDate(task.dueDate, task.completed);
  const editedAgo = formatRelativeTime(task.notesUpdatedAt);

  return (
    <motion.aside
      initial={{opacity: 0, x: 18}}
      animate={{opacity: 1, x: 0}}
      exit={{opacity: 0, x: 18}}
      transition={{duration: 0.2, ease: TD_EASE}}
      aria-label="Task details"
      className="td-theme-surface flex flex-col h-full border-l shrink-0"
      style={{
        width: '320px',
        backgroundColor: 'var(--td-surface)',
        borderColor: 'var(--td-border)',
      }}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between shrink-0 border-b"
        style={{
          padding: 'var(--td-space-3) var(--td-space-4)',
          borderColor: 'var(--td-border)',
        }}
      >
        <div className="flex items-center gap-2">
          <TaskCheckbox
            checked={task.completed}
            onChange={() => onToggle(task.id)}
            ariaLabel={`Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`}
          />
          <span
            style={{
              fontSize: 'var(--td-text-12)',
              fontWeight: 'var(--td-weight-medium)',
              color: task.completed
                ? 'var(--td-success-text)'
                : 'var(--td-text-muted)',
            }}
          >
            {task.completed ? 'Completed' : 'Pending'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Tooltip label="Delete task" side="bottom">
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              aria-label="Delete task"
              className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-white/5"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: 'var(--td-radius-control)',
                color: 'var(--td-danger-text)',
              }}
            >
              <Trash2 size={14} strokeWidth={1.5} />
            </button>
          </Tooltip>
          <Tooltip label="Close detail panel" side="bottom">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail panel"
              className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-white/5"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: 'var(--td-radius-control)',
                color: 'var(--td-text-muted)',
              }}
            >
              <X size={15} strokeWidth={1.5} />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Body */}
      <div
        className="td-scroll flex-1 min-h-0 space-y-5"
        style={{padding: 'var(--td-space-4)'}}
      >
        {/* Editable Title */}
        <div>
          <label
            htmlFor="td-detail-title"
            style={{
              display: 'block',
              marginBottom: '6px',
              fontSize: 'var(--td-text-11)',
              fontWeight: 'var(--td-weight-semibold)',
              color: 'var(--td-text-muted)',
            }}
          >
            Task
          </label>
          <input
            id="td-detail-title"
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitTitle();
                e.currentTarget.blur();
              }
            }}
            className="td-input w-full border outline-none"
            style={{
              height: '36px',
              padding: '0 var(--td-space-3)',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: 'var(--td-bg)',
              borderColor: 'var(--td-border)',
              color: 'var(--td-text)',
              fontSize: 'var(--td-text-14)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          />
        </div>

        {/* Priority & Due Date */}
        <div className="space-y-2">
          <span
            style={{
              display: 'block',
              fontSize: 'var(--td-text-11)',
              fontWeight: 'var(--td-weight-semibold)',
              color: 'var(--td-text-muted)',
            }}
          >
            Schedule & priority
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityDropdown
              value={task.priority}
              onChange={(priority) => onUpdate({id: task.id, priority})}
              compact
            />
            <DatePickerButton
              value={task.dueDate}
              onChange={(dueDate) => onUpdate({id: task.id, dueDate})}
              compact
            />
            {overdue && (
              <span
                className="inline-flex items-center gap-1 border"
                style={{
                  padding: '2px 8px',
                  borderRadius: 'var(--td-radius-pill)',
                  backgroundColor: 'var(--td-overdue-bg)',
                  borderColor: 'var(--td-overdue-border)',
                  color: 'var(--td-overdue-text)',
                  fontSize: 'var(--td-text-11)',
                  fontWeight: 'var(--td-weight-medium)',
                }}
              >
                <Clock size={10} strokeWidth={1.6} />
                Overdue
              </span>
            )}
          </div>
        </div>

        {/* Full Per-Task Notes Editor */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="td-detail-notes"
              style={{
                fontSize: 'var(--td-text-11)',
                fontWeight: 'var(--td-weight-semibold)',
                color: 'var(--td-text-muted)',
              }}
            >
              Notes
            </label>
            <AnimatePresence>
              {savedVisible && (
                <motion.span
                  initial={{opacity: 0, y: 2}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0}}
                  className="inline-flex items-center gap-1"
                  style={{
                    fontSize: 'var(--td-text-11)',
                    color: 'var(--td-success-text)',
                    fontWeight: 'var(--td-weight-medium)',
                  }}
                >
                  <Check size={11} strokeWidth={1.75} />
                  Saved
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <textarea
            id="td-detail-notes"
            rows={6}
            value={notesDraft}
            onFocus={() => setIsNoteFocused(true)}
            onBlur={() => setIsNoteFocused(false)}
            onChange={(e) => handleNotesChange(e.target.value)}
            placeholder="Write task notes, links, or '- ' bullet points..."
            className="td-input td-scroll w-full border outline-none resize-y select-text"
            style={{
              minHeight: '124px',
              padding: 'var(--td-space-3)',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: 'var(--td-inset-bg)',
              borderColor: 'var(--td-border)',
              color: 'var(--td-text)',
              fontSize: 'var(--td-text-13)',
              lineHeight: '1.55',
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span
              style={{
                fontSize: 'var(--td-text-11)',
                color: 'var(--td-text-muted)',
              }}
            >
              {editedAgo
                ? `Edited ${editedAgo}`
                : 'Line breaks, "- " bullets & URLs'}
            </span>
          </div>
        </div>

        {/* Live Formatted Note Preview (clickable URLs + bullets) */}
        {notesDraft.trim().length > 0 && (
          <div
            className="border space-y-2"
            style={{
              padding: 'var(--td-space-3)',
              borderRadius: 'var(--td-radius-card)',
              backgroundColor: 'var(--td-elevated)',
              borderColor: 'var(--td-border)',
            }}
          >
            <div
              style={{
                fontSize: 'var(--td-text-11)',
                fontWeight: 'var(--td-weight-semibold)',
                color: 'var(--td-text-muted)',
              }}
            >
              Formatted view
            </div>
            <NoteRenderer notes={notesDraft} />
          </div>
        )}
      </div>
    </motion.aside>
  );
}
