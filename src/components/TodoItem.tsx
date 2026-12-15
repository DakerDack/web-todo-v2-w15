import { memo } from 'react';
import type { Todo } from '../todo';
import { useTheme } from '../context/ThemeContext';

export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  busy?: boolean;
}

export const TodoItem = memo(function TodoItem({ todo, onToggle, onEdit, onDelete, busy = false }: TodoItemProps) {
  const { theme } = useTheme();
  if (import.meta.env.DEV) console.log('[TodoItem render]', todo.id, todo.text);

  return (
    <li className={`todo-item theme-${theme}${todo.completed ? ' done' : ''}`} data-id={todo.id}>
      <button
        className="todo-text-button"
        type="button"
        disabled={busy}
        onClick={() => onToggle(todo.id)}
        aria-label={`切换任务：${todo.text}`}
      >
        {todo.text}
      </button>
      <button
        className="complete-btn"
        type="button"
        disabled={busy}
        onClick={() => onToggle(todo.id)}
        aria-label={`${todo.completed ? '取消完成' : '完成'}：${todo.text}`}
      >
        {todo.completed ? '撤销完成' : '完成'}
      </button>
      <button className="edit-btn" type="button" disabled={busy} onClick={() => onEdit(todo.id)}>
        编辑
      </button>
      <button className="delete-btn" type="button" disabled={busy} onClick={() => onDelete(todo.id)}>
        删除
      </button>
    </li>
  );
});
