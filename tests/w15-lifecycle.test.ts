import { afterEach, describe, expect, test, vi } from 'vitest';
import { deleteTodo, fetchTodos, isAbortError, updateTodo } from '../src/api/todos';
import { fetchStats, parseStats } from '../src/api/stats';

afterEach(() => vi.unstubAllGlobals());

function stubJSON(payload: unknown, status = 200): void {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status })));
}

describe('W15 阶段 2：独立统计、请求取消、更新与删除', () => {
  test('GET /api/stats 解析三项统计', async () => {
    stubJSON({ total: 3, completed: 1, active: 2 });
    await expect(fetchStats()).resolves.toEqual({ total: 3, completed: 1, active: 2 });
    expect(fetch).toHaveBeenCalledWith('/api/stats', expect.objectContaining({ signal: undefined }));
  });
  test('统计字段不是数字时应报解析错误', async () => {
    stubJSON({ total: '3', completed: 1, active: 2 });
    await expect(fetchStats()).rejects.toMatchObject({ kind: 'parse' });
  });
  test('统计数字总和不一致时应报解析错误', () => {
    expect(() => parseStats({ total: 5, completed: 1, active: 2 })).toThrow();
  });
  test('统计接口 500 只产生自己的 HTTP 错误', async () => {
    stubJSON({ message: 'fail' }, 500);
    await expect(fetchStats()).rejects.toMatchObject({ kind: 'http', status: 500 });
  });
  test('统计接口 network 异常会被分类', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(fetchStats()).rejects.toMatchObject({ kind: 'network' });
  });
  test('fetchTodos 将 AbortSignal 透传给 fetch', async () => {
    const controller = new AbortController();
    stubJSON([{ id: 1, text: '合法任务', completed: false }]);
    await fetchTodos(controller.signal);
    expect(fetch).toHaveBeenCalledWith('/api/todos', expect.objectContaining({ signal: controller.signal }));
  });
  test('AbortError 可以被识别，不应作为网络故障展示', async () => {
    const aborted = new DOMException('The user aborted a request.', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(aborted));
    expect(isAbortError(aborted)).toBe(true);
    await expect(fetchTodos()).rejects.toMatchObject({ name: 'AbortError' });
  });
  test('PUT 更新返回的 Todo 必须经过运行时校验', async () => {
    stubJSON({ id: 7, text: '更新完成', completed: true });
    await expect(updateTodo(7, { completed: true })).resolves.toEqual({ id: 7, text: '更新完成', completed: true });
    expect(fetch).toHaveBeenCalledWith('/api/todos/7', expect.objectContaining({ method: 'PUT' }));
  });
  test('DELETE 204 无响应体时不解析 JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(deleteTodo(7)).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith('/api/todos/7', expect.objectContaining({ method: 'DELETE' }));
  });
});
