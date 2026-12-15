/** Standalone Node regression test: Worker REST contract using a small D1 stub.
 * Real D1 integration must still be verified with Wrangler/remote deployment.
 * Filename intentionally avoids .test.mjs so Vitest will not collect it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

class FakeD1 {
  constructor() {
    this.todos = new Map([[1, { id: 1, text: '来自 Mock API 的示例任务', completed: 0 }]]);
    this.nextId = 2;
  }
  prepare(sql) {
    const db = this;
    let args = [];
    return {
      bind(...values) { args = values; return this; },
      async all() {
        if (sql.startsWith('SELECT id, text, completed FROM todos ORDER BY id')) {
          return { results: [...db.todos.values()].map((row) => ({ ...row })) };
        }
        throw new Error(`unexpected all: ${sql}`);
      },
      async first() {
        if (sql.startsWith('SELECT COUNT(*)')) {
          const values = [...db.todos.values()];
          return { total: values.length, completed: values.filter((item) => item.completed).length };
        }
        if (sql.startsWith('INSERT INTO todos')) {
          const item = { id: db.nextId++, text: args[0], completed: 0 };
          db.todos.set(item.id, item);
          return { ...item };
        }
        if (sql.startsWith('UPDATE todos')) {
          const id = args.at(-1);
          const current = db.todos.get(id);
          if (!current) return null;
          const update = { ...current };
          let i = 0;
          if (sql.includes('text = ?')) update.text = args[i++];
          if (sql.includes('completed = ?')) update.completed = args[i++];
          db.todos.set(id, update);
          return { ...update };
        }
        throw new Error(`unexpected first: ${sql}`);
      },
      async run() {
        if (!sql.startsWith('DELETE FROM todos WHERE id = ?')) throw new Error(`unexpected run: ${sql}`);
        const found = db.todos.delete(args[0]);
        return { meta: { changes: found ? 1 : 0 } };
      },
    };
  }
}

const env = {
  DB: new FakeD1(),
  ASSETS: { fetch: async () => new Response('<html><div id="root"></div></html>', {
    headers: { 'Content-Type': 'text/html' },
  }) },
};
async function invoke(path, options) {
  return worker.fetch(new Request(`https://example.workers.dev${path}`, options), env);
}
const post = (obj) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
const put = (obj) => ({ method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });

test('Worker API: GET/POST/PUT/DELETE/stats/health + errors + SPA fallback', async () => {
  let res = await invoke('/api/todos');
  assert.equal(res.status, 200);
  assert.equal((await res.json())[0].completed, false);

  res = await invoke('/api/todos', post({ text: '   ' }));
  assert.equal(res.status, 422);
  res = await invoke('/api/todos', { method: 'POST', body: '{bad json' });
  assert.equal(res.status, 400);
  res = await invoke('/api/todos', post({ text: 'W15 Worker 验证' }));
  assert.equal(res.status, 201);
  const added = await res.json();
  assert.equal(added.text, 'W15 Worker 验证');
  assert.equal(added.completed, false);

  res = await invoke(`/api/todos/${added.id}`, put({ completed: true, text: '修改成功' }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: added.id, text: '修改成功', completed: true });
  res = await invoke('/api/stats');
  assert.deepEqual(await res.json(), { total: 2, active: 1, completed: 1 });
  res = await invoke(`/api/todos/${added.id}`, { method: 'DELETE' });
  assert.equal(res.status, 204);
  assert.equal(await res.text(), '');
  res = await invoke(`/api/todos/${added.id}`, { method: 'DELETE' });
  assert.equal(res.status, 404);
  res = await invoke('/api/no-such-endpoint');
  assert.equal(res.status, 404);
  res = await invoke('/health');
  assert.equal((await res.json()).ok, true);
  res = await invoke('/todos');
  assert.match(await res.text(), /id="root"/);
});
