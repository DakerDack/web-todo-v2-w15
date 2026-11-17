import { useEffect, useState } from 'react';
import {
  addTodo,
  clearCompleted,
  editTodo,
  loadTodos,
  makeNextId,
  removeTodo,
  toggleTodo,
  MAX_TEXT_LENGTH,
  type Todo,
} from '../todo';
import { useTheme } from '../context/ThemeContext';
import { ThemeToggle } from './ThemeToggle';
import { TodoForm } from './TodoForm';
import { TodoList } from './TodoList';

const STORAGE_KEY = 'todos';
const LEGACY_STORAGE_KEY = 'w7-todos';
type Filter = 'all' | 'active' | 'done';
type FeedbackType = 'success' | 'error' | '';

function readInitialTodos(): Todo[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null) return loadTodos(saved);
    return loadTodos(window.localStorage.getItem(LEGACY_STORAGE_KEY));
  } catch {
    return [];
  }
}

function getVisibleTodos(todos: readonly Todo[], filter: Filter): Todo[] {
  if (filter === 'active') return todos.filter((todo) => !todo.completed);
  if (filter === 'done') return todos.filter((todo) => todo.completed);
  return [...todos];
}

export function TodoApp() {
  const { theme } = useTheme();
  // 惰性初始化：首次挂载前读取；不要另设读取 Effect。
  const [todos, setTodos] = useState<Todo[]>(readInitialTodos);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('');

  // Todo 持久化只有此一个写入 Effect，依赖 todos。
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      setFeedback('保存失败，请检查浏览器存储权限。');
      setFeedbackType('error');
    }
    if (import.meta.env.DEV) console.log('todos:', todos);
  }, [todos]);

  function handleAdd(): void {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > MAX_TEXT_LENGTH) {
      setFeedback('内容不能为空，且长度不得超过 120 个字符。');
      setFeedbackType('error');
      return;
    }
    setTodos((previous) => addTodo(previous, trimmed, makeNextId(previous)));
    setText('');
    setFeedback('添加成功');
    setFeedbackType('success');
  }

  function handleToggle(id: number): void {
    setTodos((previous) => toggleTodo(previous, id));
  }

  function handleDelete(id: number): void {
    setTodos((previous) => removeTodo(previous, id));
  }

  function handleEdit(id: number): void {
    const current = todos.find((todo) => todo.id === id);
    if (!current) return;
    const answer = window.prompt('编辑待办事项：', current.text);
    if (answer === null) return;
    setTodos((previous) => editTodo(previous, id, answer));
  }

  const visibleTodos = getVisibleTodos(todos, filter);

  return (
    <div className={`app-surface theme-${theme}`}>
      <main className="shell">
        <header className="app-header">
          <div>
            <div className="eyebrow">Web programming · Week 12</div>
            <h1>我的 Todo 清单</h1>
            <p className="lead">React V4.0：Context 主题切换与安全持久化。</p>
          </div>
          <ThemeToggle />
        </header>
        <section className="card">
          <TodoForm
            text={text}
            feedback={feedback}
            feedbackType={feedbackType}
            onTextChange={setText}
            onAdd={handleAdd}
          />
          <div className="list-head">
            <h2>Todo 列表</h2>
            <span className="hint">
              共 {todos.length} 项，已完成 {todos.filter((todo) => todo.completed).length} 项
            </span>
          </div>
          <div className="filter-bar" role="group" aria-label="筛选任务">
            <span className="filter-label">查看任务：</span>
            <button
              type="button"
              className="filter-btn"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              全部
            </button>
            <button
              type="button"
              className="filter-btn"
              aria-pressed={filter === 'active'}
              onClick={() => setFilter('active')}
            >
              未完成
            </button>
            <button
              type="button"
              className="filter-btn"
              aria-pressed={filter === 'done'}
              onClick={() => setFilter('done')}
            >
              已完成
            </button>
            <button
              type="button"
              className="filter-btn"
              onClick={() => setTodos((previous) => clearCompleted(previous))}
            >
              清除已完成
            </button>
          </div>
          <TodoList
            todos={visibleTodos}
            onToggle={handleToggle}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
          <p className="empty-note">任务保存于 localStorage 的 todos 键；主题由 Context 管理。</p>
        </section>
      </main>
    </div>
  );
}
