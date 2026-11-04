import { describe, expect, test } from 'vitest';
import {
  addTodo,
  loadTodos,
  parseTodoId,
  toggleTodo,
  MAX_TEXT_LENGTH,
  type Todo,
} from '../src/todo.js';

describe('业务边界修补测试', () => {
  test('维度1·空值：null 不改变任务数组', () => {
    const todos: Todo[] = [];
    expect(addTodo(todos, null, 1)).toEqual([]);
  });

  test('维度4·越界：超过最大长度时拒绝添加', () => {
    const todos: Todo[] = [];
    expect(addTodo(todos, 'a'.repeat(MAX_TEXT_LENGTH + 1), 1)).toHaveLength(0);
  });

  test('维度6·重复：允许同文本，任务 ID 必须不同', () => {
    const first = addTodo([], '学习 TS', 1);
    const second = addTodo(first, '学习 TS', 2);
    expect(second.map((todo) => todo.id)).toEqual([1, 2]);
    expect(second.map((todo) => todo.text)).toEqual(['学习 TS', '学习 TS']);
  });

  test('维度3·类型：dataset.id 必须是严格的安全整数文本', () => {
    expect(parseTodoId('123')).toBe(123);
    expect(parseTodoId('123abc')).toBeNull();
    expect(parseTodoId('1.5')).toBeNull();
    expect(parseTodoId('')).toBeNull();
    expect(parseTodoId(undefined)).toBeNull();
  });

  test('维度8·依赖：损坏存储数据时返回空数组', () => {
    expect(loadTodos('broken-json')).toEqual([]);
    expect(loadTodos('{"name":"test"}')).toEqual([]);
  });

  test('有效性审查：断言具体内容而不是仅断言存在', () => {
    const after = addTodo([], '学习 TS', 1);
    expect(after[0].text).toBe('学习 TS');
  });

  test('状态审查：不存在的 ID 不能影响其他任务', () => {
    const before: Todo[] = [{ id: 1, text: '学习 TS', completed: false }];
    expect(toggleTodo(before, 999)).toEqual(before);
  });
});
