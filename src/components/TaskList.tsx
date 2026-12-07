import {CheckCircle2, SearchX, Sparkles} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import type {FilterTab, Task, UpdateTaskPayload} from '../types/todo';
import {TaskSkeleton, TD_EASE} from './CustomControls';
import {TaskItem} from './TaskItem';

interface TaskListProps {
  tasks: Task[];
  filter: FilterTab;
  searchQuery: string;
  selectedTaskId: string | null;
  isLoading?: boolean;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onUpdate: (payload: UpdateTaskPayload) => void;
  onDelete: (id: string) => void;
}

export function TaskList({
  tasks,
  filter,
  searchQuery,
  selectedTaskId,
  isLoading = false,
  onSelect,
  onToggle,
  onUpdate,
  onDelete,
}: TaskListProps) {
  if (isLoading) {
    return <TaskSkeleton />;
  }

  if (tasks.length === 0) {
    const hasSearch = searchQuery.trim().length > 0;
    const emptyTitle = hasSearch
      ? 'No matching tasks or notes.'
      : 'All clear. Enjoy your day.';
    const emptySubtext = hasSearch
      ? `Nothing matched "${searchQuery.trim()}". Try a different keyword.`
      : filter === 'completed'
        ? 'Completed tasks will appear here once you check them off.'
        : filter === 'pending'
          ? 'Nothing left on your plate right now.'
          : 'Add a task above or press Enter to get started.';

    return (
      <motion.div
        initial={{opacity: 0, y: 6}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.22, ease: TD_EASE}}
        className="flex flex-col items-center justify-center text-center border"
        style={{
          padding: 'var(--td-space-8) var(--td-space-6)',
          borderRadius: 'var(--td-radius-card)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border)',
          boxShadow: 'var(--td-inner-highlight)',
        }}
      >
        <div
          className="inline-flex items-center justify-center mb-4"
          style={{
            width: '52px',
            height: '52px',
            borderRadius: 'var(--td-radius-pill)',
            background: 'var(--td-accent-tint)',
            color: 'var(--td-accent-text)',
          }}
        >
          {hasSearch ? (
            <SearchX size={24} strokeWidth={1.5} aria-hidden="true" />
          ) : filter === 'completed' ? (
            <Sparkles size={24} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={24} strokeWidth={1.5} aria-hidden="true" />
          )}
        </div>
        <p
          className="td-heading"
          style={{
            margin: 0,
            fontSize: 'var(--td-text-16)',
            fontWeight: 'var(--td-weight-semibold)',
            color: 'var(--td-text)',
          }}
        >
          {emptyTitle}
        </p>
        <p
          style={{
            marginTop: 'var(--td-space-1)',
            marginBottom: 0,
            maxWidth: '300px',
            fontSize: 'var(--td-text-13)',
            color: 'var(--td-text-muted)',
            lineHeight: '1.5',
          }}
        >
          {emptySubtext}
        </p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-2">
      <AnimatePresence mode="popLayout" initial={false}>
        {tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            isSelected={selectedTaskId === task.id}
            onSelect={onSelect}
            onToggle={onToggle}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
