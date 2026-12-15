import type { FormEvent } from 'react';

export interface TodoFormProps {
  text: string;
  feedback: string;
  feedbackType: 'success' | 'error' | '';
  onTextChange: (value: string) => void;
  onAdd: () => void;
  submitting?: boolean;
  disabled?: boolean;
}

export function TodoForm({ text, feedback, feedbackType, onTextChange, onAdd, submitting = false, disabled = false }: TodoFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onAdd();
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="todo-input">输入待办事项</label>
      <div className="form-row">
        <input
          id="todo-input"
          type="text"
          maxLength={121}
          placeholder="例如：完成 Web 实验报告"
          autoComplete="off"
          value={text}
          disabled={disabled || submitting}
          onChange={(event) => onTextChange(event.target.value)}
        />
        <button type="submit" disabled={disabled || submitting}>{submitting ? '提交中…' : '添加 Todo'}</button>
      </div>
      <p className="feedback" data-type={feedbackType} role="status" aria-live="polite">
        {feedback}
      </p>
    </form>
  );
}
