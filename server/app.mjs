/** W15 同源生产演示服务：Node 内置 HTTP，供应 dist 和 Mock REST API。
 * 内存数据仅用于实验演示；进程重启、部署、休眠后恢复初始样例。
 */
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const MAX_TEXT_LENGTH = 120;
const LIMIT_BYTES = 8 * 1024;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(value));
}

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT_LENGTH;
}

async function readJsonBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > LIMIT_BYTES) throw new Error('请求体超过 8KB');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('请求体不是有效 JSON');
  }
}

async function serveFile(res, filePath) {
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return false;
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath)] ?? 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': filePath.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    createReadStream(filePath).pipe(res);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') return false;
    throw error;
  }
}

export function createAppServer({ distDir = resolve('dist') } = {}) {
  // 每个服务进程一份模拟状态。不是持久化数据库，也不是生产业务 API。
  let todos = [{ id: 1, text: '来自 Mock API 的示例任务', completed: false }];
  let nextId = 2;
  const root = resolve(distDir);

  return createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const path = url.pathname;
    try {
      if (path === '/health' && method === 'GET') {
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path.startsWith('/api/')) {
        if (path === '/api/todos' && method === 'GET') {
          sendJson(res, 200, todos);
          return;
        }
        if (path === '/api/stats' && method === 'GET') {
          const completed = todos.filter((item) => item.completed).length;
          sendJson(res, 200, { total: todos.length, active: todos.length - completed, completed });
          return;
        }
        if (path === '/api/todos' && method === 'POST') {
          const body = await readJsonBody(req);
          if (!body || typeof body !== 'object' || !validText(body.text)) {
            sendJson(res, 422, { success: false, message: 'text 不能为空，且不能超过 120 字符' });
            return;
          }
          const created = { id: nextId++, text: body.text.trim(), completed: false };
          todos = [...todos, created];
          sendJson(res, 201, created);
          return;
        }
        const match = /^\/api\/todos\/(\d+)$/.exec(path);
        if (match && (method === 'PUT' || method === 'DELETE')) {
          const id = Number(match[1]);
          const index = todos.findIndex((item) => item.id === id);
          if (index < 0) {
            sendJson(res, 404, { success: false, message: '任务不存在' });
            return;
          }
          if (method === 'DELETE') {
            todos = todos.filter((item) => item.id !== id);
            res.writeHead(204, { 'Cache-Control': 'no-store' });
            res.end();
            return;
          }
          const changes = await readJsonBody(req);
          if (!changes || typeof changes !== 'object' || Array.isArray(changes) ||
              (!('text' in changes) && !('completed' in changes)) ||
              ('text' in changes && !validText(changes.text)) ||
              ('completed' in changes && typeof changes.completed !== 'boolean')) {
            sendJson(res, 422, { success: false, message: '任务更新字段无效' });
            return;
          }
          const updated = { ...todos[index],
            ...('text' in changes ? { text: changes.text.trim() } : {}),
            ...('completed' in changes ? { completed: changes.completed } : {}),
          };
          todos = todos.map((item) => item.id === id ? updated : item);
          sendJson(res, 200, updated);
          return;
        }
        sendJson(res, 404, { success: false, message: '接口不存在' });
        return;
      }

      if (method !== 'GET' && method !== 'HEAD') {
        sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
        return;
      }
      // 资源只从 dist 目录内读取，资源缺失直接返回 404；前端路由回退到 index.html。
      if (path.startsWith('/assets/')) {
        let requested;
        try { requested = decodeURIComponent(path); } catch { requested = ''; }
        const candidate = resolve(root, `.${requested}`);
        if (!candidate.startsWith(root + sep) || !await serveFile(res, candidate)) {
          sendJson(res, 404, { success: false, message: '静态资源不存在' });
        }
        return;
      }
      // Vite 的 favicon 等静态资源；只允许列出的根级文件。
      if (['/favicon.ico', '/vite.svg', '/robots.txt'].includes(path)) {
        if (await serveFile(res, join(root, path.slice(1)))) return;
        sendJson(res, 404, { success: false, message: '静态资源不存在' });
        return;
      }
      if (method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end();
        return;
      }
      const html = await readFile(join(root, 'index.html'));
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(html);
    } catch (error) {
      if (!res.headersSent) {
        sendJson(res, path.startsWith('/api/') ? 400 : 500, {
          success: false,
          message: error instanceof Error ? error.message : '服务器错误',
        });
      } else res.end();
    }
  });
}
