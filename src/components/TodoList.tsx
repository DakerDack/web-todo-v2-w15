import type { Todo } from '../todo';
import { TodoItem } from './TodoItem';

export interface TodoListProps {
  todos: readonly Todo[];
  onToggle: (id: number) => void;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  busyIds?: ReadonlySet<number>;
}

export function TodoList({ todos, onToggle, onEdit, onDelete, busyIds }: TodoListProps) {
  return (
    <ul id="todo-list" aria-label="待办事项列表">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
          busy={busyIds?.has(todo.id) ?? false}
        />
      ))}
    </ul>
  );
}
