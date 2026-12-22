# W15 阶段 3：Render 部署方案（历史记录，已弃用）

**注意：本文件记录的是早期 Render Node Web Service 备选方案，不是最终部署说明。请勿按本文件执行生产部署步骤。**

最终上线方案已经改为 **Cloudflare Workers + D1**，生产 API 由 `worker/index.mjs` 处理，数据库由 D1 提供，静态资源与 SPA History Fallback 由 `wrangler.toml` 配置。

请以仓库根目录的 `W15_Cloudflare_部署说明.txt` 和 `wrangler.toml` 为准。线上验收应使用实际的 `workers.dev` 地址，确认 `/todos` 刷新、`/api/todos`、`/api/stats` 与 D1 持久化。

保留本文件仅用于说明曾评估过 Render 方案；仓库中的 `server/app.mjs`、`server/index.mjs`、`render.yaml` 和 `tests/w15-server.test.mjs` 属于本地 Node 演示/回归资产，不代表最终生产运行环境。
