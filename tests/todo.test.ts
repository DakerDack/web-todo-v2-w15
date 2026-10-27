import { describe, expect, test } from 'vitest';
import { addTodo, toggleTodo, type Todo } from '../src/todo.js';

describe('Todo 基础业务测试', () => {
  test('正常添加：长度增加且文本正确', () => {
    const before: Todo[] = [];
    const after = addTodo(before, '学习 TS', 1);
    expect(after).toHaveLength(1);
    expect(after[0].text).toBe('学习 TS');
    expect(after[0].completed).toBe(false);
    expect(before).toHaveLength(0);
  });

  test('纯空格：拒绝添加', () => {
    const todos: Todo[] = [];
    expect(addTodo(todos, '   ', 1)).toHaveLength(0);
  });

  test('空字符串：拒绝添加', () => {
    const todos: Todo[] = [];
    expect(addTodo(todos, '', 1)).toHaveLength(0);
  });

  test('切换状态：仅目标任务翻转', () => {
    const todos: Todo[] = [
      { id: 1, text: '学习 TS', completed: false },
      { id: 2, text: '复习 Web', completed: false },
    ];
    const changed = toggleTodo(todos, 1);
    expect(changed[0].completed).toBe(true);
    expect(changed[1]).toEqual(todos[1]);
    expect(todos[0].completed).toBe(false);
  });

  test('不存在的 ID：不崩溃且状态不变', () => {
    const todos: Todo[] = [{ id: 1, text: '学习 TS', completed: false }];
    expect(toggleTodo(todos, 999)).toEqual(todos);
  });
});
