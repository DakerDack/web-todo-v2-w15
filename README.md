# Web Todo V5.0 · React + TypeScript + Cloudflare Workers + D1

本仓库是在 W14 多页面 React Todo 基础上完成的 W15 增量版本：通过 Fetch 对接同源 REST API，并使用 Cloudflare Workers + D1 部署。生产 Todo 数据来自 D1；不是从浏览器 localStorage 读取。

## 页面与数据边界

- `/`：HomePage。
- `/todos`：正式 Todo 页面，通过 `/api/todos` 进行 GET / POST / PUT / DELETE；统计通过独立的 `/api/stats` 获取。
- `/archive`：独立的内存状态演示，不与正式 Todo 共享数据。
- `*`：NotFoundPage。

## 关键目录

- `src/api/todos.ts`：Fetch 请求封装、HTTP / 网络 / 业务 / 数据错误分类、Todo 运行时校验。
- `src/api/stats.ts`：统计数据运行时校验。
- `src/hooks/useTodos.ts`：Todo 请求状态、AbortController 清理、旧 GET 竞态保护、写操作锁。
- `src/hooks/useStats.ts`：独立统计请求状态，不让统计接口故障阻断 Todo。
- `src/pages/TodoPage.tsx`：正式 API Todo 页面。
- `src/pages/ArchivePage.tsx`：独立内存演示页。
- `mock/mockApi.ts`：仅供 Vite 开发服务器使用的本地 Mock API；重启后数据重置。
- `worker/index.mjs`：生产 Cloudflare Worker REST API。
- `migrations/0001_init.sql`：D1 数据表初始化。
- `wrangler.toml`：Worker、D1 绑定及 SPA History Fallback 配置。

## 本地检查

在项目根目录运行：

```powershell
npm ci
npm run typecheck
npm run test
npm run lint
npm run build
npm run test:server
node --test tests/w15-cloudflare.node.mjs
```

`npm run test:server` 检查保留的本地 Node 演示服务；`tests/w15-cloudflare.node.mjs` 使用 D1 stub 回归 Worker API 契约。两者都不能替代真实 Cloudflare D1 线上验证。

开发环境运行 `npm run dev`。Vite 插件会提供同源 `/api` Mock；`npm run preview` 本身不包含该开发 Mock 服务。

## Cloudflare Workers + D1 部署

最终生产部署使用 Cloudflare Workers + D1，不使用 Render Node Web Service：

1. 首次部署时创建 D1 数据库，并将真实 database ID 写入 `wrangler.toml` 的 `[[d1_databases]]`。
2. 登录 Cloudflare：`npx wrangler login`。
3. 执行远程迁移：`npx wrangler d1 migrations apply DB --remote`。
4. 通过上面的 typecheck、test、lint、build 和 Worker stub 测试。
5. 执行 `npx wrangler deploy`。

生产环境保持 `VITE_API_URL` 未设置，前端使用同源 `/api`，由 Worker 处理 API、由 D1 持久化数据。不要将密钥放入 `VITE_*` 前端环境变量。

线上验收入口：

- `/todos`：直接访问及刷新应正常。
- `/api/todos`：返回 Todo JSON 数组。
- `/api/stats`：返回 total / active / completed。
- `/health`：返回健康状态 JSON。

## 数据与安全说明

Cloudflare D1 是课程演示数据库，当前没有用户账号隔离。不要存放真实个人信息或敏感数据。开发 Mock 数据仅在本地进程内存中；生产 Worker 数据保存在 D1 中。
