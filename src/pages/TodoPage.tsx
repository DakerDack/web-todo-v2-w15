import { useCallback, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MAX_TEXT_LENGTH, type Todo } from '../todo';
import { TodoForm } from '../components/TodoForm';
import { TodoList } from '../components/TodoList';
import { useTodos } from '../hooks/useTodos';
import { useStats } from '../hooks/useStats';

type Filter = 'all' | 'active' | 'done';
type FeedbackType = 'success' | 'error' | '';

function getVisibleTodos(todos: readonly Todo[], filter: Filter): Todo[] {
  if (filter === 'active') return todos.filter((todo) => !todo.completed);
  if (filter === 'done') return todos.filter((todo) => todo.completed);
  return [...todos];
}

export function TodoPage() {
  const { search } = useLocation();
  const {
    todos, status, error, mutationError, submitting, busyIds, completedCount, dataRevision,
    retry, addTodo, toggleTodo, editTodo, removeTodo, clearCompleted,
  } = useTodos(search);
  // 与 todos 的请求状态、错误完全独立；CRUD 成功后刷新服务端统计。
  const { stats, status: statsStatus, error: statsError, retryStats } = useStats(search, dataRevision);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('');

  async function handleAdd(): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > MAX_TEXT_LENGTH) {
      setFeedback('内容不能为空，且长度不得超过 120 个字符。');
      setFeedbackType('error');
      return;
    }
    const success = await addTodo(trimmed);
    if (success) {
      setText('');
      setFeedback('API 添加成功');
      setFeedbackType('success');
    } else {
      setFeedback('添加未成功，请查看接口错误提示。');
      setFeedbackType('error');
    }
  }

  const handleEdit = useCallback((id: number): void => {
    const current = todos.find((todo) => todo.id === id);
    if (!current) return;
    const answer = window.prompt('编辑待办事项：', current.text);
    if (answer === null) return;
    const value = answer.trim();
    if (!value || value.length > MAX_TEXT_LENGTH) {
      setFeedback('编辑内容不能为空，且长度不得超过 120 个字符。');
      setFeedbackType('error');
      return;
    }
    void editTodo(id, value);
  }, [todos, editTodo]);

  // 保留 React.memo 的收益：输入框内容变动不会重建这些按钮回调。
  const handleToggle = useCallback((id: number): void => { void toggleTodo(id); }, [toggleTodo]);
  const handleDelete = useCallback((id: number): void => { void removeTodo(id); }, [removeTodo]);
  const visibleTodos = useMemo(() => getVisibleTodos(todos, filter), [todos, filter]);

  return (
    <main className="todo-page">
      <header className="app-header">
        <div>
          <h1>我的 Todo 清单</h1>
          <p className="lead">React V5.0：通过 Fetch 从 Mock API 读取与保存任务。</p>
        </div>
      </header>
      <section className="card">
        <TodoForm
          text={text}
          feedback={feedback}
          feedbackType={feedbackType}
          onTextChange={setText}
          onAdd={() => { void handleAdd(); }}
          submitting={submitting}
          disabled={status !== 'ready'}
        />
        <div className="list-head">
          <h2>Todo 列表</h2>
          <span className="hint">共 {todos.length} 项，已完成 {completedCount} 项</span>
        </div>
        <div role="status" aria-live="polite">
          {status === 'loading' && <p className="api-loading">正在从 /api/todos 加载任务…</p>}
          {error && (
            <div className="api-error" role="alert">
              <span>{error}</span>
              <button className="filter-btn" type="button" onClick={retry}>重新加载 Todo</button>
            </div>
          )}
          {mutationError && <p className="api-error" role="alert">{mutationError}</p>}
        </div>
        {status === 'ready' && (
          <>
            <div className="filter-bar" role="group" aria-label="筛选任务">
              <span className="filter-label">查看任务：</span>
              <button type="button" className="filter-btn" aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}>全部</button>
              <button type="button" className="filter-btn" aria-pressed={filter === 'active'}
                onClick={() => setFilter('active')}>未完成</button>
              <button type="button" className="filter-btn" aria-pressed={filter === 'done'}
                onClick={() => setFilter('done')}>已完成</button>
              <button type="button" className="filter-btn" disabled={busyIds.size > 0}
                onClick={() => { void clearCompleted(); }}>清除已完成</button>
            </div>
            <TodoList
              todos={visibleTodos}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={handleDelete}
              busyIds={busyIds}
            />
          </>
        )}
        <p className="empty-note">当前 Todo 数据以 API 返回值为准，不再从 localStorage 读取。</p>

        <div className="stats-panel" aria-label="独立统计接口状态">
          <div className="list-head">
            <h2>服务器统计 /api/stats</h2>
            <button type="button" className="filter-btn" onClick={retryStats}>刷新统计</button>
          </div>
          {statsStatus === 'loading' && <p className="api-loading">正在单独加载统计…</p>}
          {statsStatus === 'error' && (
            <div className="api-error" role="alert">
              <span>统计加载失败（Todo 列表不受影响）：{statsError}</span>
              <button type="button" className="filter-btn" onClick={retryStats}>重试统计</button>
            </div>
          )}
          {statsStatus === 'ready' && stats && (
            <p className="stats-line" role="status">
              总数 <strong>{stats.total}</strong> · 未完成 <strong>{stats.active}</strong> · 已完成 <strong>{stats.completed}</strong>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
