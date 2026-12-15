import { useCallback, useState } from 'react';
import {
  addTodo as addTodoItem,
  makeNextId,
  removeTodo as removeTodoItem,
  toggleTodo as toggleTodoItem,
  type Todo,
} from '../todo';

export function useLocalTodos(initialTodos: Todo[] | (() => Todo[]) = []) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);

  const addTodo = useCallback((text: string): void => {
    setTodos((previous) => addTodoItem(previous, text, makeNextId(previous)));
  }, []);

  const toggleTodo = useCallback((id: number): void => {
    setTodos((previous) => toggleTodoItem(previous, id));
  }, []);

  const removeTodo = useCallback((id: number): void => {
    setTodos((previous) => removeTodoItem(previous, id));
  }, []);

  return { todos, setTodos, addTodo, toggleTodo, removeTodo };
}
