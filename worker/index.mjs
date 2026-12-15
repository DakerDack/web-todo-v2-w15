/**
 * W15 Cloudflare Worker: React SPA assets + same-origin REST API backed by D1.
 * This is a server-side entrypoint; it does not replace Vite's local Mock plugin
 * or the existing Node server (which is retained for local regression tests).
 */
const MAX_TEXT_LENGTH = 120;
const MAX_BODY_BYTES = 8 * 1024;

function respond(value, status = 200) {
  return Response.json(value, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function fail(status, message) {
  return respond({ success: false, message }, status);
}

function todoFromRow(row) {
  return { id: row.id, text: row.text, completed: Boolean(row.completed) };
}

function validText(text) {
  return typeof text === 'string' && text.trim().length > 0 && text.length <= MAX_TEXT_LENGTH;
}

async function readBody(request) {
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    throw { status: 413, message: '请求体不能超过 8KB' };
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw { status: 422, message: '请求体必须是 JSON 对象' };
    }
    return parsed;
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error) throw error;
    throw { status: 400, message: '请求体不是有效 JSON' };
  }
}

async function handleApi(request, db, path) {
  const method = request.method.toUpperCase();
  if (path === '/api/todos' && method === 'GET') {
    const result = await db.prepare('SELECT id, text, completed FROM todos ORDER BY id').all();
    return respond(result.results.map(todoFromRow));
  }
  if (path === '/api/stats' && method === 'GET') {
    const row = await db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(completed), 0) AS completed FROM todos').first();
    const total = Number(row.total);
    const completed = Number(row.completed);
    return respond({ total, active: total - completed, completed });
  }
  if (path === '/api/todos' && method === 'POST') {
    const body = await readBody(request);
    if (!validText(body.text)) return fail(422, 'text 不能为空，且不能超过 120 字符');
    const row = await db.prepare('INSERT INTO todos (text, completed) VALUES (?, 0) RETURNING id, text, completed')
      .bind(body.text.trim()).first();
    return respond(todoFromRow(row), 201);
  }
  const match = /^\/api\/todos\/(\d+)$/.exec(path);
  if (match && (method === 'PUT' || method === 'DELETE')) {
    const id = Number(match[1]);
    if (!Number.isSafeInteger(id) || id <= 0) return fail(404, '任务不存在');
    if (method === 'DELETE') {
      const result = await db.prepare('DELETE FROM todos WHERE id = ?').bind(id).run();
      if (!result.meta || result.meta.changes === 0) return fail(404, '任务不存在');
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    }
    const body = await readBody(request);
    const hasText = Object.hasOwn(body, 'text');
    const hasCompleted = Object.hasOwn(body, 'completed');
    if ((!hasText && !hasCompleted) ||
      (hasText && !validText(body.text)) ||
      (hasCompleted && typeof body.completed !== 'boolean')) {
      return fail(422, '任务更新字段无效');
    }
    const fields = [];
    const values = [];
    if (hasText) { fields.push('text = ?'); values.push(body.text.trim()); }
    if (hasCompleted) { fields.push('completed = ?'); values.push(body.completed ? 1 : 0); }
    const row = await db.prepare(`UPDATE todos SET ${fields.join(', ')} WHERE id = ? RETURNING id, text, completed`)
      .bind(...values, id).first();
    if (!row) return fail(404, '任务不存在');
    return respond(todoFromRow(row));
  }
  return fail(404, '接口不存在');
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/health') {
      return request.method === 'GET' ? respond({ ok: true }) : fail(405, 'Method Not Allowed');
    }
    if (path.startsWith('/api/')) {
      if (!env.DB) return fail(503, 'D1 数据库未绑定');
      try {
        return await handleApi(request, env.DB, path);
      } catch (error) {
        if (error && typeof error === 'object' && 'status' in error && Number.isInteger(error.status)) {
          return fail(error.status, error.message || '请求错误');
        }
        console.error('W15 API unexpected error', error);
        return fail(500, '数据库或服务内部错误');
      }
    }
    // For non-API paths, Cloudflare's assets router normally serves files/SPA
    // before running this script; this fallback handles explicit Worker routing.
    return env.ASSETS.fetch(request);
  },
};
