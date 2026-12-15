import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { addTodo, editTodo, isTodo, toggleTodo, type Todo } from '../src/todo';

// 开发用的同源 Mock 服务。独立于浏览器状态，模拟真实 HTTP REST API；重启 Vite 后重置数据。
export function localMockApi(): Plugin {
  let todos: Todo[] = [{ id: 1, text: '来自 Mock API 的示例任务', completed: false }];
  let nextId = 2;

  function json(res: ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  }

  async function parseBody(req: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bytes += buffer.length;
      if (bytes > 8192) throw new Error('请求体过长');
      chunks.push(buffer);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  }

  return {
    name: 'w15-local-mock-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();
        const method = req.method ?? 'GET';
        try {
          // 模拟慢 GET：切换 URL 查询参数时，可在 Network 面板观察旧请求被取消。
          if (method === 'GET') {
            const raw = url.pathname === '/api/stats'
              ? url.searchParams.get('mockStatsDelay')
              : url.searchParams.get('mockDelay');
            const delay = Number(raw);
            if (raw !== null && Number.isFinite(delay) && delay > 0) {
              await new Promise<void>((resolve) => setTimeout(resolve, Math.min(delay, 3000)));
            }
          }
          // 只用于 W15 四类错误的开发截图；生产环境没有此逻辑。
          if (method === 'GET' && url.pathname === '/api/todos') {
            const simulated = url.searchParams.get('mockError');
            if (simulated === '404' || simulated === '500') {
              json(res, Number(simulated), { message: '模拟 HTTP 错误' });
              return;
            }
            if (simulated === 'business') {
              json(res, 200, { success: false, message: '模拟业务校验失败' });
              return;
            }
            if (simulated === 'bad-json') {
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{ invalid json');
              return;
            }
            if (simulated === 'bad-data') {
              json(res, 200, [{ id: 'not-a-number', text: '错误数据', completed: false }]);
              return;
            }
            json(res, 200, todos);
            return;
          }

          if (method === 'GET' && url.pathname === '/api/stats') {
            const simulated = url.searchParams.get('mockStatsError');
            if (simulated === '500' || simulated === '404') {
              json(res, Number(simulated), { message: '模拟统计接口 HTTP 错误' });
              return;
            }
            if (simulated === 'bad-data') {
              json(res, 200, { total: '错误数字', completed: 0, active: 0 });
              return;
            }
            const completed = todos.filter((todo) => todo.completed).length;
            json(res, 200, { total: todos.length, completed, active: todos.length - completed });
            return;
          }

          if (method === 'POST' && url.pathname === '/api/todos') {
            const body = await parseBody(req);
            if (typeof body !== 'object' || body === null || !('text' in body)) {
              json(res, 400, { success: false, message: '缺少 text 字段' });
              return;
            }
            const next = addTodo(todos, body.text, nextId);
            if (next.length === todos.length) {
              json(res, 422, { success: false, message: '任务内容非法' });
              return;
            }
            todos = next;
            nextId += 1;
            json(res, 201, todos[todos.length - 1]);
            return;
          }

          const match = /^\/api\/todos\/(\d+)$/.exec(url.pathname);
          if (match) {
            const id = Number(match[1]);
            const current = todos.find((todo) => todo.id === id);
            if (!current) {
              json(res, 404, { success: false, message: '任务不存在' });
              return;
            }
            if (method === 'DELETE') {
              todos = todos.filter((todo) => todo.id !== id);
              res.writeHead(204);
              res.end();
              return;
            }
            if (method === 'PUT') {
              const body = await parseBody(req);
              if (typeof body !== 'object' || body === null || Array.isArray(body)) {
                json(res, 422, { success: false, message: '更新数据应为对象' });
                return;
              }
              const changes = body as Record<string, unknown>;
              let changed: Todo = current;
              if ('text' in changes) {
                const result = editTodo([current], id, changes.text)[0];
                if (result === current) {
                  json(res, 422, { success: false, message: '非法任务内容' });
                  return;
                }
                changed = result;
              }
              if ('completed' in changes) {
                if (typeof changes.completed !== 'boolean') {
                  json(res, 422, { success: false, message: 'completed 必须是布尔值' });
                  return;
                }
                if (changes.completed !== changed.completed) changed = toggleTodo([changed], id)[0];
              }
              if (!isTodo(changed)) {
                json(res, 422, { success: false, message: '更新后的 Todo 结构非法' });
                return;
              }
              todos = todos.map((todo) => todo.id === id ? changed : todo);
              json(res, 200, changed);
              return;
            }
          }
          json(res, 404, { success: false, message: '接口不存在' });
        } catch (error: unknown) {
          json(res, 400, { success: false, message: error instanceof Error ? error.message : '请求失败' });
        }
      });
    },
  };
}
