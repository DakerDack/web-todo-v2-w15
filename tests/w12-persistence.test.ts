import { describe, expect, test } from 'vitest';
import { loadTodos } from '../src/todo';

describe('W12 localStorage 数据正确性回归', () => {
  test('有效任务 JSON 能恢复', () => {
    expect(loadTodos('[{"id":1,"text":"测试任务","completed":false}]')).toEqual([
      { id: 1, text: '测试任务', completed: false },
    ]);
  });

  test('非法 JSON 不抛异常', () => {
    expect(loadTodos('{broken')).toEqual([]);
  });

  test('合法 JSON 但不是数组时返回空数组', () => {
    expect(loadTodos('{"id":1}')).toEqual([]);
  });

  test('过滤无效记录，保留有效记录', () => {
    const raw = JSON.stringify([
      { id: 1, text: '测试任务', completed: false },
      { id: 2, text: '   ', completed: false },
      { id: 3, text: '异常类型', completed: 'false' },
    ]);
    expect(loadTodos(raw)).toEqual([{ id: 1, text: '测试任务', completed: false }]);
  });
});
