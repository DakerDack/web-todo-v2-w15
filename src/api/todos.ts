import { isTodo, MAX_TEXT_LENGTH, type Todo } from '../todo';

export type ApiErrorKind = 'network' | 'http' | 'business' | 'parse';

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const label: Record<ApiErrorKind, string> = {
      network: '网络错误', http: 'HTTP 错误', business: '业务错误', parse: '数据解析错误',
    };
    return `${label[error.kind]}：${error.message}`;
  }
  return error instanceof Error ? `请求失败：${error.message}` : '请求失败：未知异常';
}

// 开发环境默认请求同源 /api；部署时若接口不在同一域名，可设置 VITE_API_URL。
const apiOrigin = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

async function sendRequest(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${apiOrigin}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch (error: unknown) {
    if (isAbortError(error)) throw error;
    throw new ApiError('network', error instanceof Error ? error.message : '无法连接 API');
  }
}

async function readResponse(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    // 非 2xx 的主要事实是 HTTP 状态；只有成功响应的 JSON 解析失败才归为 parse。
    if (!response.ok) {
      throw new ApiError('http', `接口返回 ${response.status} ${response.statusText}`.trim(), response.status);
    }
    throw new ApiError('parse', '返回内容不是有效 JSON');
  }

  if (!response.ok) {
    // Worker 将字段校验失败作为 422 + { success:false } 返回，归类为业务错误。
    if (response.status === 422 && isRecord(payload) && payload.success === false) {
      throw new ApiError(
        'business',
        typeof payload.message === 'string' ? payload.message : '服务端拒绝操作',
        response.status,
      );
    }
    throw new ApiError('http', `接口返回 ${response.status} ${response.statusText}`.trim(), response.status);
  }

  if (isRecord(payload) && payload.success === false) {
    throw new ApiError('business', typeof payload.message === 'string' ? payload.message : '服务端拒绝操作');
  }
  return payload;
}

export async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  return readResponse(await sendRequest(path, init));
}

function parseTodo(value: unknown): Todo {
  if (!isTodo(value)) throw new ApiError('parse', '任务字段或类型不符合 Todo 结构');
  return { id: value.id, text: value.text, completed: value.completed };
}

// 仅开发环境支持模拟错误和延迟；不改变实际业务 API 的默认请求路径。
export function mockQuery(search: string, fields: readonly string[]): string {
  if (!import.meta.env.DEV) return '';
  const input = new URLSearchParams(search);
  const output = new URLSearchParams();
  for (const field of fields) {
    const value = input.get(field);
    if (value !== null) output.set(field, value);
  }
  const result = output.toString();
  return result ? `?${result}` : '';
}

export async function fetchTodos(signal?: AbortSignal, search?: string): Promise<Todo[]> {
  const query = mockQuery(search ?? (typeof window === 'undefined' ? '' : window.location.search),
    ['mockError', 'mockDelay']);
  const payload = await request(`/api/todos${query}`, { signal });
  if (!Array.isArray(payload)) throw new ApiError('parse', 'GET /api/todos 应返回数组');
  const todos = payload.map(parseTodo);
  if (new Set(todos.map((todo) => todo.id)).size !== todos.length) {
    throw new ApiError('parse', '服务端返回了重复任务 ID');
  }
  return todos;
}

export async function createTodo(text: string): Promise<Todo> {
  const value = text.trim();
  if (!value || value.length > MAX_TEXT_LENGTH) {
    throw new ApiError('business', `任务内容长度必须在 1～${MAX_TEXT_LENGTH} 字符之间`);
  }
  return parseTodo(await request('/api/todos', {
    method: 'POST', body: JSON.stringify({ text: value }),
  }));
}

export async function updateTodo(
  id: number, changes: { text?: string; completed?: boolean },
): Promise<Todo> {
  return parseTodo(await request(`/api/todos/${id}`, {
    method: 'PUT', body: JSON.stringify(changes),
  }));
}

export async function deleteTodo(id: number): Promise<void> {
  await request(`/api/todos/${id}`, { method: 'DELETE' });
}
