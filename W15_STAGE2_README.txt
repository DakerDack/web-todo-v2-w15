W15 阶段2补丁：请求生命周期、取消/竞态、CRUD防重复、独立stats

一、使用方法
1. 必须先应用并验证「W15_阶段1_MockAPI_GET_POST_错误处理.zip」。
2. 当前 Git 分支保持 feature/w15-mock-api-deploy。
3. 将本 ZIP 内容解压覆盖到 D:\WebTodoW7 根目录（ZIP 内路径直接以 src/、mock/、tests/ 开头）。
4. 在新的 PowerShell 执行：
   cd D:\WebTodoW7
   npm run typecheck
   npm run test
   npm run lint
   npm run build
   npm run dev -- --port 5124
   注意：原先运行的 Vite 若仍占用 5124，先按 Ctrl+C 结束后重启。

二、实际验证（打开浏览器的 Network：Preserve log；禁用缓存可选）
  A. 正常 Todo： http://localhost:5124/todos
     GET /api/todos 200 + GET /api/stats 200；添加/完成/编辑/删除后统计同步刷新。
     连续双击「添加 Todo」，应只有 1 条 POST，页面只新增 1 条；这只是客户端防重复保护，不等于服务端幂等。
  B. 模拟仅 stats 失败： http://localhost:5124/todos?mockStatsError=500
     Todo 列表仍可见，统计区域单独出现错误提示和「重试统计」。
  C. 模拟慢请求与竞态： http://localhost:5124/todos?mockDelay=2500
     看到「正在加载」，立刻切换查询参数到 ?mockDelay=0（可通过浏览器前进/后退导航），
     浏览器 Network 中旧 GET 的取消/失败状态可能显示为 (canceled)。最终列表以新请求为准。
     更稳妥：打开该慢链接后立即点击顶部 Archive 演示，再返回 Todo 清单；检查无旧加载覆盖和报错。
  D. 模拟 Todo 请求失败： http://localhost:5124/todos?mockError=500
     Todo 区域错误，stats 独立可加载；点击「重新加载 Todo」可重试（模拟错误不消除则仍会失败）。
  E. 切换「全部/未完成/已完成」，显示应与筛选条件一致，状态不与 stats 混淆。

三、截图建议（第二阶段共 3 张，不重复第一阶段已有图）
  1. ?mockStatsError=500，Todo 列表正常 + 统计单独失败。
  2. ?mockDelay=2500 的「正在加载」，最好包含 Network GET；用于三态证据。
  3. POST 仅一次（Network）+ 页面新增任务；如果已有第一阶段 POST201 证据，可优先拍一次重复点击测试；
     竞态的取消证据可以用截图 2 的 Network 状态附加体现。

四、实现边界
  - 正式页面的数据来源是 Mock API；Archive 演示依旧使用内存 Hook。
  - 请求成功后的服务端统计与 Todo 请求各自维护 loading/error/data。
  - 取消旧 GET 只阻止旧结果更新前端，绝不保证服务端没有执行操作；POST/PUT/DELETE 未在客户端设置取消。
  - 每一项 PUT/DELETE 用相同 ID 锁；POST 使用独立同步锁。后端幂等需要服务端持久化幂等键，本阶段 Mock 不保证。
  - GET 中途若写操作已成功，会放弃旧 GET 并刷新，避免覆盖最新列表。
  - 本地 Mock 通过 Vite 的 apply:'serve' 插件提供，npm run build 成功并不代表线上 /api 可用；真正线上 API、SPA fallback、环境变量和 Lighthouse 在阶段3处理。
  - 模拟参数 ?mockError、?mockDelay、?mockStatsError、?mockStatsDelay 仅用于开发环境。
