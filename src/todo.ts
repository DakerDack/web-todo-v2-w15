export interface Todo {
  id: number;
  text: string;
  completed: boolean;
}

export const MAX_TEXT_LENGTH = 120;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function hasTodoFields(
  value: Record<string, unknown>,
): value is Record<'id' | 'text' | 'completed', unknown> {
  return 'id' in value && 'text' in value && 'completed' in value;
}

function isValidTodoId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isValidTodoText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT_LENGTH;
}

export function isTodo(value: unknown): value is Todo {
  if (!isRecord(value) || !hasTodoFields(value)) return false;
  return (
    isValidTodoId(value.id) && isValidTodoText(value.text) && typeof value.completed === 'boolean'
  );
}

export function parseTodoId(raw: string | undefined): number | null {
  if (raw === undefined || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function loadTodos(raw: string | null): Todo[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: Todo[] = [];
    const ids = new Set<number>();
    for (const entry of parsed) {
      if (isTodo(entry) && !ids.has(entry.id)) {
        ids.add(entry.id);
        result.push({ id: entry.id, text: entry.text, completed: entry.completed });
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function addTodo(todos: readonly Todo[], text: unknown, id: number): Todo[] {
  if (typeof text !== 'string') return [...todos];
  const value = text.trim();
  if (
    !value ||
    value.length > MAX_TEXT_LENGTH ||
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    todos.some((todo) => todo.id === id)
  ) {
    return [...todos];
  }
  return [...todos, { id, text: value, completed: false }];
}

export function removeTodo(todos: readonly Todo[], id: number): Todo[] {
  return todos.filter((todo) => todo.id !== id);
}

export function toggleTodo(todos: readonly Todo[], id: number): Todo[] {
  return todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo));
}

export function editTodo(todos: readonly Todo[], id: number, text: unknown): Todo[] {
  if (typeof text !== 'string') return [...todos];
  const value = text.trim();
  if (!value || value.length > MAX_TEXT_LENGTH) return [...todos];
  return todos.map((todo) => (todo.id === id ? { ...todo, text: value } : todo));
}

export function clearCompleted(todos: readonly Todo[]): Todo[] {
  return todos.filter((todo) => !todo.completed);
}

export function makeNextId(todos: readonly Todo[]): number {
  const largest = todos.reduce((max, todo) => Math.max(max, todo.id), 0);
  return Math.max(Date.now(), largest + 1);
}
