import { useCallback, useState } from 'react';
import { TodoForm } from '../components/TodoForm';
import { TodoList } from '../components/TodoList';
import { useLocalTodos } from '../hooks/useLocalTodos';
import { editTodo, MAX_TEXT_LENGTH } from '../todo';

export function ArchivePage() {
  const { todos, setTodos, addTodo, toggleTodo, removeTodo } = useLocalTodos();
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'error' | ''>('');

  function handleAdd(): void {
    const value = text.trim();
    if (!value || value.length > MAX_TEXT_LENGTH) {
      setFeedback('内容不能为空，且长度不得超过 120 个字符。');
      setFeedbackType('error');
      return;
    }
    addTodo(value);
    setText('');
    setFeedback('添加成功');
    setFeedbackType('success');
  }

  const handleEdit = useCallback((id: number): void => {
    const current = todos.find((todo) => todo.id === id);
    if (!current) return;
    const answer = window.prompt('编辑待办事项：', current.text);
    if (answer === null) return;
    setTodos((previous) => editTodo(previous, id, answer));
  }, [todos, setTodos]);

  return (
    <main className="archive-page">
      <header className="app-header">
        <div>
          <h1>Archive 演示页</h1>
          <p className="lead">只演示第二次调用 useTodos 的独立状态，不提供归档流程或本地存储。</p>
        </div>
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
          <h2>演示任务列表</h2>
          <span className="hint">共 {todos.length} 项</span>
        </div>
        <TodoList todos={todos} onToggle={toggleTodo} onEdit={handleEdit} onDelete={removeTodo} />
        <p className="empty-note">本页是纯内存演示：离开后重新进入会清空，且不影响 Todo 页面。</p>
      </section>
    </main>
  );
}
