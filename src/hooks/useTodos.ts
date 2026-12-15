import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTodo, deleteTodo, errorMessage, fetchTodos, isAbortError, updateTodo } from '../api/todos';
import type { Todo } from '../todo';

type FetchStatus = 'loading' | 'ready' | 'error';

/** 正式 Todo 列表：API 为唯一数据来源，不使用 localStorage。 */
export function useTodos(search = '') {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [status, setStatus] = useState<FetchStatus>('loading');
  const [loadError, setLoadError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyIds, setBusyIds] = useState<ReadonlySet<number>>(() => new Set());
  const [attempt, setAttempt] = useState(0);
  const [dataRevision, setDataRevision] = useState(0);
  const mounted = useRef(false);
  const adding = useRef(false);
  const busy = useRef(new Set<number>());
  // 一个旧 GET 不应该覆盖在它启动之后成功的 POST/PUT/DELETE。
  const writeVersion = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const versionAtStart = writeVersion.current;
    setStatus('loading');
    setLoadError('');
    fetchTodos(controller.signal, search)
      .then((items) => {
        if (controller.signal.aborted) return;
        if (writeVersion.current !== versionAtStart) {
          // GET 期间写操作已成功：不能用过时响应覆盖新任务，重新取服务端最新列表。
          setAttempt((previous) => previous + 1);
          return;
        }
        setTodos(items);
        setStatus('ready');
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setLoadError(errorMessage(caught));
        setStatus('error');
      });
    return () => controller.abort();
  }, [attempt, search]);

  const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

  const markSuccessfulWrite = useCallback(() => {
    writeVersion.current += 1;
    setDataRevision((previous) => previous + 1);
  }, []);

  const lockId = useCallback((id: number): boolean => {
    if (busy.current.has(id)) return false;
    busy.current.add(id);
    setBusyIds(new Set(busy.current));
    return true;
  }, []);

  const unlockId = useCallback((id: number) => {
    busy.current.delete(id);
    if (mounted.current) setBusyIds(new Set(busy.current));
  }, []);

  const addTodo = useCallback(async (text: string): Promise<boolean> => {
    if (adding.current) return false;
    adding.current = true; // 同步锁：在 React 更新 disabled 前就阻止第二次 POST。
    setSubmitting(true);
    setMutationError('');
    try {
      const created = await createTodo(text);
      if (!mounted.current) return false;
      setTodos((previous) => [...previous, created]);
      markSuccessfulWrite();
      return true;
    } catch (caught: unknown) {
      if (mounted.current) setMutationError(errorMessage(caught));
      return false;
    } finally {
      adding.current = false;
      if (mounted.current) setSubmitting(false);
    }
  }, [markSuccessfulWrite]);

  const mutateTodo = useCallback(async (
    id: number, changes: { text?: string; completed?: boolean },
  ): Promise<void> => {
    if (!lockId(id)) return;
    setMutationError('');
    try {
      const updated = await updateTodo(id, changes);
      if (mounted.current) {
        setTodos((previous) => previous.map((item) => item.id === id ? updated : item));
        markSuccessfulWrite();
      }
    } catch (caught: unknown) {
      if (mounted.current) setMutationError(errorMessage(caught));
    } finally {
      unlockId(id);
    }
  }, [lockId, markSuccessfulWrite, unlockId]);

  const toggleTodo = useCallback(async (id: number): Promise<void> => {
    const current = todos.find((todo) => todo.id === id);
    if (current) await mutateTodo(id, { completed: !current.completed });
  }, [todos, mutateTodo]);

  const editTodo = useCallback(async (id: number, text: string): Promise<void> => {
    await mutateTodo(id, { text });
  }, [mutateTodo]);

  const removeTodo = useCallback(async (id: number): Promise<void> => {
    if (!lockId(id)) return;
    setMutationError('');
    try {
      await deleteTodo(id);
      if (mounted.current) {
        setTodos((previous) => previous.filter((todo) => todo.id !== id));
        markSuccessfulWrite();
      }
    } catch (caught: unknown) {
      if (mounted.current) setMutationError(errorMessage(caught));
    } finally {
      unlockId(id);
    }
  }, [lockId, markSuccessfulWrite, unlockId]);

  const clearCompleted = useCallback(async (): Promise<void> => {
    const completed = todos.filter((todo) => todo.completed);
    await Promise.all(completed.map((todo) => removeTodo(todo.id)));
  }, [todos, removeTodo]);

  const completedCount = useMemo(() => todos.filter((todo) => todo.completed).length, [todos]);
  return {
    todos, status, error: loadError, mutationError, submitting, busyIds,
    completedCount, dataRevision,
    retry, addTodo, toggleTodo, editTodo, removeTodo, clearCompleted,
  };
}
