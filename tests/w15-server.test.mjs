import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createAppServer } from '../server/app.mjs';

const app = createAppServer({ distDir: resolve('dist') });
let root;
before(async () => {
  await new Promise((resolveStart) => app.listen(0, '127.0.0.1', resolveStart));
  root = `http://127.0.0.1:${app.address().port}`;
});
after(async () => { await new Promise((resolveClose) => app.close(resolveClose)); });

async function json(path, options) {
  const res = await fetch(root + path, options);
  return { res, body: res.status === 204 ? null : await res.json() };
}

// 单个测试中串行依赖，使最终状态与顺序明确。
test('生产服务：GET、POST、PUT、DELETE、stats、SPA 和 404', async () => {
  const initial = await json('/api/todos');
  assert.equal(initial.res.status, 200);
  assert.equal(initial.body.length, 1);
  const invalid = await json('/api/todos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: '   ' }) });
  assert.equal(invalid.res.status, 422);
  const added = await json('/api/todos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'W15 服务测试' }) });
  assert.equal(added.res.status, 201);
  assert.equal(added.body.text, 'W15 服务测试');
  const id = added.body.id;
  const modified = await json(`/api/todos/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ completed: true, text: '更新成功' }) });
  assert.equal(modified.res.status, 200);
  assert.equal(modified.body.completed, true);
  const stats = await json('/api/stats');
  assert.equal(stats.res.status, 200);
  assert.deepEqual(stats.body, { total: 2, active: 1, completed: 1 });
  const deleted = await json(`/api/todos/${id}`, { method: 'DELETE' });
  assert.equal(deleted.res.status, 204);
  const missing = await json(`/api/todos/${id}`, { method: 'DELETE' });
  assert.equal(missing.res.status, 404);
  const health = await json('/health');
  assert.equal(health.res.status, 200);
  assert.equal(health.body.ok, true);
  const spa = await fetch(root + '/todos');
  assert.equal(spa.status, 200);
  assert.match(spa.headers.get('content-type'), /text\/html/);
  assert.match(await spa.text(), /<div id="root"><\/div>/);
  const missingAsset = await json('/assets/missing.js');
  assert.equal(missingAsset.res.status, 404);
});
