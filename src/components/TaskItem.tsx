import {Check, Clock, Pencil, Trash2, X} from 'lucide-react';
import {motion} from 'motion/react';
import {useEffect, useState} from 'react';
import {isOverdueDate} from '../bridge/taskdotBridge';
import type {Priority, Task, UpdateTaskPayload} from '../types/todo';
import {
  DatePickerButton,
  formatDueDate,
  NoteStatusIcon,
  PRIORITY_CONFIG,
  PriorityBadge,
  PriorityDropdown,
  TaskCheckbox,
  TD_EASE,
  Tooltip,
} from './CustomControls';

interface TaskItemProps {
  task: Task;
  isSelected?: boolean;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onUpdate: (payload: UpdateTaskPayload) => void;
  onDelete: (id: string) => void;
}

export function TaskItem({
  task,
  isSelected = false,
  onSelect,
  onToggle,
  onUpdate,
  onDelete,
}: TaskItemProps) {
  const [hovered, setHovered] = useState(false);
  const [editing, setEditing] = useState(false);

  const [draftTitle, setDraftTitle] = useState(task.title);
  const [draftPriority, setDraftPriority] = useState<Priority | null>(
    task.priority,
  );
  const [draftDueDate, setDraftDueDate] = useState<string | null>(task.dueDate);

  useEffect(() => {
    setDraftTitle(task.title);
    setDraftPriority(task.priority);
    setDraftDueDate(task.dueDate);
  }, [task.title, task.priority, task.dueDate]);

  const commitEdit = () => {
    const trimmed = draftTitle.trim();
    if (!trimmed) return;
    onUpdate({
      id: task.id,
      title: trimmed,
      priority: draftPriority,
      dueDate: draftDueDate,
    });
    setEditing(false);
  };

  const cancelEdit = () => {
    setDraftTitle(task.title);
    setDraftPriority(task.priority);
    setDraftDueDate(task.dueDate);
    setEditing(false);
  };

  const hasNotes = task.notes.trim().length > 0;
  const overdue = isOverdueDate(task.dueDate, task.completed);
  const priorityCfg = task.priority ? PRIORITY_CONFIG[task.priority] : null;

  return (
    <motion.div
      layout
      initial={{opacity: 0, y: 8}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -6, scale: 0.98}}
      whileHover={!editing ? {y: -1} : undefined}
      transition={{duration: 0.2, ease: TD_EASE}}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => {
        if (!editing) onSelect(task.id);
      }}
      className="td-theme-surface relative overflow-hidden border group cursor-pointer"
      style={{
        borderRadius: 'var(--td-radius-card)',
        backgroundColor: isSelected
          ? 'var(--td-elevated)'
          : hovered
            ? 'var(--td-surface-hover)'
            : 'var(--td-surface)',
        borderColor: editing || isSelected
          ? 'var(--td-accent-solid)'
          : 'var(--td-border)',
        boxShadow: editing || isSelected
          ? 'var(--td-focus-ring), var(--td-shadow-card)'
          : 'var(--td-inner-highlight), var(--td-shadow-subtle)',
        padding: 'var(--td-space-3) var(--td-space-4) var(--td-space-3) 18px',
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

      {editing ? (
        <div
          className="space-y-3"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="text"
            autoFocus
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitEdit();
              if (e.key === 'Escape') cancelEdit();
            }}
            aria-label="Edit task title"
            className="td-input w-full border outline-none"
            style={{
              height: '34px',
              padding: '0 var(--td-space-3)',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: 'var(--td-bg)',
              borderColor: 'var(--td-border-strong)',
              color: 'var(--td-text)',
              fontSize: 'var(--td-text-14)',
              fontWeight: 'var(--td-weight-medium)',
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PriorityDropdown
                value={draftPriority}
                onChange={setDraftPriority}
                compact
              />
              <DatePickerButton
                value={draftDueDate}
                onChange={setDraftDueDate}
                compact
              />
            </div>
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{scale: 0.97}}
                onClick={cancelEdit}
                className="td-focus-ring inline-flex items-center gap-1 cursor-pointer border"
                style={{
                  height: '28px',
                  padding: '0 var(--td-space-3)',
                  borderRadius: 'var(--td-radius-control)',
                  backgroundColor: 'var(--td-surface)',
                  borderColor: 'var(--td-border)',
                  color: 'var(--td-text-muted)',
                  fontSize: 'var(--td-text-12)',
                  fontWeight: 'var(--td-weight-medium)',
                }}
              >
                <X size={12} strokeWidth={1.5} />
                Cancel
              </motion.button>
              <motion.button
                type="button"
                whileTap={{scale: 0.97}}
                onClick={commitEdit}
                className="td-focus-ring inline-flex items-center gap-1 cursor-pointer"
                style={{
                  height: '28px',
                  padding: '0 var(--td-space-3)',
                  borderRadius: 'var(--td-radius-control)',
                  background: 'var(--td-accent-gradient)',
                  color: 'var(--td-text-on-accent)',
                  fontSize: 'var(--td-text-12)',
                  fontWeight: 'var(--td-weight-medium)',
                }}
              >
                <Check size={12} strokeWidth={1.75} />
                Save
              </motion.button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <div className="pt-0.5">
            <TaskCheckbox
              checked={task.completed}
              onChange={() => onToggle(task.id)}
              ariaLabel={`Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <span
                className="transition-all break-words"
                style={{
                  fontSize: 'var(--td-text-14)',
                  fontWeight: 'var(--td-weight-medium)',
                  lineHeight: '20px',
                  color: task.completed
                    ? 'var(--td-text-muted)'
                    : 'var(--td-text)',
                  textDecoration: task.completed ? 'line-through' : 'none',
                  opacity: task.completed ? 0.56 : 1,
                  transitionDuration: '200ms',
                }}
              >
                {task.title}
              </span>

              <div
                className="flex items-center gap-1 shrink-0 transition-opacity"
                style={{
                  opacity: hovered || isSelected ? 1 : 0,
                  pointerEvents: hovered || isSelected ? 'auto' : 'none',
                  transitionDuration: '150ms',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <Tooltip label={hasNotes ? 'Open notes' : 'Add notes'}>
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.94}}
                    onClick={() => onSelect(task.id)}
                    aria-label={hasNotes ? 'Open task notes' : 'Add task notes'}
                    className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: 'var(--td-radius-control)',
                      backgroundColor: isSelected
                        ? 'var(--td-accent-tint)'
                        : 'transparent',
                    }}
                  >
                    <NoteStatusIcon hasNote={hasNotes} size={14} />
                  </motion.button>
                </Tooltip>

                <Tooltip label="Quick edit">
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.94}}
                    onClick={() => setEditing(true)}
                    aria-label="Edit task"
                    className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: 'var(--td-radius-control)',
                      color: 'var(--td-text-muted)',
                    }}
                  >
                    <Pencil size={14} strokeWidth={1.5} />
                  </motion.button>
                </Tooltip>

                <Tooltip label="Delete task">
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.94}}
                    onClick={() => onDelete(task.id)}
                    aria-label="Delete task"
                    className="td-focus-ring inline-flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: 'var(--td-radius-control)',
                      color: 'var(--td-danger-text)',
                    }}
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </motion.button>
                </Tooltip>
              </div>
            </div>

            {/* 1-line note preview when note exists */}
            {hasNotes && (
              <p
                className="truncate m-0 mt-1"
                style={{
                  fontSize: 'var(--td-text-12)',
                  color: 'var(--td-text-muted)',
                  opacity: task.completed ? 0.5 : 0.85,
                }}
              >
                {task.notes.replace(/\s+/g, ' ').trim()}
              </p>
            )}

            {/* Metadata chips line */}
            {(task.priority || task.dueDate || hasNotes) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {task.priority && <PriorityBadge priority={task.priority} />}
                {task.dueDate && (
                  <span
                    className="td-tabular inline-flex items-center gap-1 border"
                    style={{
                      padding: '2px var(--td-space-2)',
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
                    <Clock size={10} strokeWidth={1.6} aria-hidden="true" />
                    {overdue ? 'Overdue · ' : ''}
                    {formatDueDate(task.dueDate)}
                  </span>
                )}
                {hasNotes && (
                  <span
                    className="inline-flex items-center gap-1 border"
                    style={{
                      padding: '2px var(--td-space-2)',
                      borderRadius: 'var(--td-radius-pill)',
                      backgroundColor: 'var(--td-accent-tint)',
                      borderColor: 'transparent',
                      color: 'var(--td-accent-text)',
                      fontSize: 'var(--td-text-11)',
                      fontWeight: 'var(--td-weight-medium)',
                    }}
                  >
                    <NoteStatusIcon hasNote size={11} />
                    Note
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
