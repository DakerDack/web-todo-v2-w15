import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiError, createTodo, errorMessage, fetchTodos, request } from '../src/api/todos';

const goodTodo = { id: 10, text: '来自 API', completed: false };
afterEach(() => vi.unstubAllGlobals());

function mockResponse(payload: unknown, status = 200): void {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), {
    status,
    statusText: status === 500 ? 'Internal Server Error' : 'OK',
    headers: { 'content-type': 'application/json' },
  })));
}

describe('W15 API 输入校验和错误分类', () => {
  test('GET 返回合法 Todo[]', async () => {
    mockResponse([goodTodo]);
    await expect(fetchTodos()).resolves.toEqual([goodTodo]);
    expect(fetch).toHaveBeenCalledWith('/api/todos', expect.objectContaining({ signal: undefined }));
  });
  test('GET 500 必须保持 http 错误（即使响应体含 success:false）', async () => {
    mockResponse({ success: false, message: 'server error' }, 500);
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'http', status: 500 });
  });
  test('Worker 422 + success:false 应归类为 business 错误', async () => {
    mockResponse({ success: false, message: '任务内容非法' }, 422);
    await expect(request('/api/todos', {
      method: 'POST',
      body: JSON.stringify({ text: ' ' }),
    })).rejects.toMatchObject({
      kind: 'business',
      status: 422,
      message: '任务内容非法',
    });
  });
  test('GET 顶层不是数组应报解析错误', async () => {
    mockResponse({ todos: [goodTodo] });
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'parse' });
  });
  test('GET 数组元素结构非法应报解析错误', async () => {
    mockResponse([{ id: '10', text: '错误 id', completed: false }]);
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'parse' });
  });
  test('GET 不允许重复 ID', async () => {
    mockResponse([goodTodo, goodTodo]);
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'parse' });
  });
  test('GET 业务失败 200 也识别为 business', async () => {
    mockResponse({ success: false, message: '业务不允许' });
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'business' });
  });
  test('网络错误有明确分类', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'network' });
  });
  test('POST 向 API 发送 JSON 并解析 Todo', async () => {
    mockResponse(goodTodo, 201);
    await expect(createTodo(' 来自 API ')).resolves.toEqual(goodTodo);
    expect(fetch).toHaveBeenCalledWith('/api/todos', expect.objectContaining({
      method: 'POST', body: JSON.stringify({ text: '来自 API' }),
    }));
  });
  test('错误消息区分四类异常', () => {
    expect(errorMessage(new ApiError('network', '离线'))).toContain('网络错误');
    expect(errorMessage(new ApiError('http', '404'))).toContain('HTTP 错误');
    expect(errorMessage(new ApiError('business', '不允许'))).toContain('业务错误');
    expect(errorMessage(new ApiError('parse', '无效 JSON'))).toContain('数据解析错误');
  });
});
