import {CornerDownLeft, Plus} from 'lucide-react';
import {motion} from 'motion/react';
import {useState, type FormEvent} from 'react';
import type {CreateTaskPayload, Priority} from '../types/todo';
import {
  DatePickerButton,
  PriorityDropdown,
  TD_EASE,
} from './CustomControls';

interface TaskFormProps {
  onAddTask: (payload: CreateTaskPayload) => void;
}

export function TaskForm({onAddTask}: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority | null>(null);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      priority,
      dueDate,
    });
    setTitle('');
    setPriority(null);
    setDueDate(null);
  };

  const canSubmit = title.trim().length > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="td-theme-surface border"
      style={{
        borderRadius: 'var(--td-radius-card)',
        backgroundColor: 'var(--td-surface)',
        borderColor: isFocused
          ? 'var(--td-accent-solid)'
          : 'var(--td-border)',
        boxShadow: isFocused
          ? 'var(--td-focus-ring), var(--td-shadow-card)'
          : 'var(--td-inner-highlight), var(--td-shadow-subtle)',
        padding: 'var(--td-space-3)',
        transition:
          'border-color var(--td-duration-fast) var(--td-ease), box-shadow var(--td-duration-fast) var(--td-ease)',
      }}
    >
      <div className="flex items-center gap-2">
        <Plus
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
          style={{color: isFocused ? 'var(--td-accent-text)' : 'var(--td-text-muted)'}}
          className="shrink-0"
        />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Add a new task..."
          aria-label="New task title"
          className="w-full bg-transparent border-0 outline-none"
          style={{
            color: 'var(--td-text)',
            fontSize: 'var(--td-text-14)',
            fontWeight: 'var(--td-weight-medium)',
          }}
        />
        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <kbd
            className="inline-flex items-center gap-1 border"
            style={{
              padding: '2px 6px',
              borderRadius: '6px',
              borderColor: 'var(--td-border)',
              backgroundColor: 'var(--td-elevated)',
              color: 'var(--td-text-muted)',
              fontSize: 'var(--td-text-11)',
              fontFamily: 'var(--td-font-sans)',
            }}
          >
            <CornerDownLeft size={10} strokeWidth={1.5} />
            Enter
          </kbd>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t"
        style={{borderColor: 'var(--td-border)'}}
      >
        <div className="flex items-center gap-2">
          <PriorityDropdown value={priority} onChange={setPriority} compact />
          <DatePickerButton value={dueDate} onChange={setDueDate} compact />
        </div>

        <motion.button
          type="submit"
          disabled={!canSubmit}
          whileHover={canSubmit ? {y: -1} : undefined}
          whileTap={canSubmit ? {scale: 0.97} : undefined}
          transition={{duration: 0.15, ease: TD_EASE}}
          className="td-focus-ring inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            height: '28px',
            padding: '0 var(--td-space-3)',
            borderRadius: 'var(--td-radius-control)',
            background: 'var(--td-accent-gradient)',
            color: 'var(--td-text-on-accent)',
            fontSize: 'var(--td-text-12)',
            fontWeight: 'var(--td-weight-medium)',
            boxShadow: canSubmit ? '0 2px 10px rgba(99, 102, 241, 0.32)' : 'none',
          }}
        >
          Add task
        </motion.button>
      </div>
    </form>
  );
}
