W15 第一阶段：Mock API GET/POST 与异常处理（保留 W14 基础逻辑）
=======================================================
1. 先保证自己位于 feature/w15-mock-api-deploy 分支，并且没有未提交的本地修改。
2. 将本补丁 ZIP 解压到 D:\WebTodoW7 覆盖同名文件（不要覆盖 main/W14 分支）。
3. PowerShell 运行：
    cd D:\WebTodoW7
    npm run typecheck
    npm run test
    npm run lint
    npm run build
    npm run dev -- --port 5124
4. Chrome 打开 http://localhost:5124/todos，Network 中应看到 GET /api/todos，
   页面显示“来自 Mock API 的示例任务”。输入“W15测试A”后点“添加 Todo”，
   Network 中应看到 POST /api/todos 的 201 响应。
5. 开发环境错误测试：打开 http://localhost:5124/todos?mockError=500，
   会看到“HTTP 错误：接口返回 500 ...”及“重新加载”按钮。
   还可测试 ?mockError=404、business、bad-json、bad-data。
   回到 /todos 后恢复正常。不要将错误模拟的 URL 用作正式业务。
6. 截图建议最少两张：
   - 正常 GET 列表（最好有 Chrome Network GET/POST 明细）；
   - 500 错误提示（含页面 URL、重试按钮）。
7. 此补丁同时保留 PUT/DELETE 兼容原来的完成、编辑、删除功能。
   任务 2 将进一步专门检查路由/筛选竞态、stats 独立请求与部署配置。

注意：
- 本地 Mock API 在 Vite 开发服务器中通过真实 HTTP 提供 /api/todos、/api/stats。
- Mock 数据保存在 Node 进程内，重启 Vite 即重置；它不是老师提供的课程服务。
- Vite preview 与生产 build 不提供这个开发 Mock API；上线前仍需真正可访问的后端 API。
- VITE_API_URL 可设为 API 服务 origin（不要附加 /api），默认使用同源 /api。
- TodoPage 不再读写 localStorage；ArchivePage 仍是独立纯内存演示。
- 实际终端结果和浏览器截图必须由学生本机运行后提供，不要将补丁存在视为运行验收通过。
