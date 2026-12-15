W15 阶段 3：线上 Mock API + React SPA 部署支持（Render Node Web Service）

一、补丁说明
在阶段 2 现有目录覆盖解压。本 ZIP 新增 server/app.mjs、server/index.mjs、tests/w15-server.test.mjs、render.yaml、.gitignore，修改 package.json 和 index.html。
其余 React / API / Hook 源码不动。Node 服务同域提供 /api/todos、/api/stats 和 dist 静态文件。/todos 或 /archive 直接访问和刷新回退到 index.html；/api/* 不会误回退 HTML。
注意：这是课程演示 Mock，数据保存在 Node 进程内存。服务重启、部署、免费实例休眠都可能重置为样例任务；绝不是持久化生产后端。

二、本地预检（PowerShell）
  cd D:\WebTodoW7
  npm run typecheck
  npm run test
  npm run lint
  npm run build
  npm run test:server
  npm start
此时浏览器访问 http://localhost:10000/todos 和 http://localhost:10000/api/todos ，以及 /api/stats 。按 Ctrl+C 关闭。
若端口冲突： $env:PORT=5126; npm start （完成后 Remove-Item Env:PORT）
请注意 npm run dev 仍提供开发环境模拟 API，npm start 才检验生产部署服务器。

三、推送 Gitee W15 功能分支（勿改动 W14 或 main）
  git branch --show-current
  git status --short
  git diff --check
  git add -A
  git diff --cached --check
  git diff --cached --stat
  git commit -m "feat: W15 mock API lifecycle and production deployment"
  git push -u origin feature/w15-mock-api-deploy

四、Render 部署（账户操作由本人执行，可能需要可访问的公共仓库）
访问 https://dashboard.render.com/ ， New > Web Service > Public Git Repository 。
填公开仓库地址：https://gitee.com/painkillerlove/web-todo-v2.git （若 Render 无法克隆 Gitee，可另镜像到 GitHub 并连接那个仓库；原 Gitee 分支不变）。
Branch: feature/w15-mock-api-deploy
Runtime / Language: Node
Build Command: npm ci && npm run build
Start Command: npm start
Health Check Path: /health
如有 Free 计划可选且你认可其限制，可选 Free。
本项目 API 同源：生产部署不要把 VITE_API_URL 设置为 localhost；不填该变量即可走相对路径 /api。若先前配过 VITE_API_URL，请在 Render 环境变量中删除或留空再重新部署。
部署成功后平台会给一个实际 URL，必须亲自打开确认，不能凭构建成功填写。

五、W15 任务 3 的实际验证
1. https://<你的真实站点域名>/  能打开首页。
2. https://<你的真实站点域名>/todos 刷新后 200 并正常显示 Todo 页面（SPA fallback）。
3. https://<你的真实站点域名>/api/todos 显示 JSON 数组，不是 HTML。 
4. https://<你的真实站点域名>/api/stats 显示统计 JSON。
5. 在线页面添加一条任务（POST 201），再加载 /api/todos 验证列表变化；不要声称数据能跨重启永久保存。
6. Chrome DevTools > Lighthouse 运行一次，记录实测 LCP、CLS 和 TBT；普通 Lighthouse 导航实验不直接测量 INP。若老师要求 INP，请另在 Chrome DevTools > Performance > Live metrics 中进行真实交互并记录观测值，或使用 PageSpeed Insights 的 CrUX 实际用户数据（若网站已有足够样本）；没有就如实注明“本次无法获得 INP”，不能拿 TBT 充当 INP。
7. 报告中解释：开发阶段 VITE_API_URL 默认空值即使用同源 Vite Mock；生产服务使用同源 Node API，生产构建同样留空。若使用跨域 API，VITE_API_URL 在 build 阶段注入，并同时配置服务端 CORS；不是运行时动态切换。

六、关于 HTTP 404 / abort / POST 幂等性（AI 审查准备）
- fetch 收到 HTTP 404、500 不会自动进入 catch；必须检查 response.ok。
- as Todo[] 是 TS 静态断言，不进行运行时校验；Array.isArray 只验证外层是数组，还要逐项校验字段类型与重复 ID。
- catch 接收 unknown，用 instanceof Error 或自定义 ApiError 收窄。
- AbortController 只取消前端等待/结果接收，不保证服务器没执行 POST；客户端禁用按钮不能替代服务器幂等键。
- 同一 GET 竞态应在 cleanup 中 abort，并检查 signal.aborted；旧请求不应覆盖新请求。
- 状态按资源拆分：Todo loading 和 stats loading 独立，POST submitting 另外管理。

七、提交报告前需用户提供真实证据
实际 URL、/todos 直接刷新、/api/todos JSON、Lighthouse 一次截图、终端检查结果及 git 提交输出。不能凭 README 填造部署结果。
