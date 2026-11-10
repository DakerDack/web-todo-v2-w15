# W11 Todo V4.0 · React + TypeScript

该工程从 W10 Vite + TypeScript 版本迁移而来，复用 `src/todo.ts` 的不可变纯函数和原有 12 个 Vitest 用例。

## 组件

- `src/components/TodoApp.tsx`：useState 状态、操作回调、筛选、持久化
- `src/components/TodoForm.tsx`：受控输入和添加事件
- `src/components/TodoList.tsx`：列表和 Props 透传
- `src/components/TodoItem.tsx`：单项显示、完成/编辑/删除事件回传

页面由 React JSX 渲染，无命令式创建、删除或修改任务 DOM 元素。

## 验证命令

```powershell
npm install
npm run typecheck
npm run test
npm run build
npm run lint
npm run dev
```

浏览器通过终端提供的 Vite 地址访问（通常为 `http://localhost:5173/`）。

## W11 报告证据

1. `npm run build` 成功终端截图。
2. React 页面添加“任务A”的截图。
3. `npm run test` 全通过终端截图（12 项）。
4. `src/components/` 的 4 个组件目录结构截图。
5. 源码级搜索老师要求检查的三种原生 DOM API 的结果截图（仅搜索项目源码，排除依赖和构建文件）。
6. 开发者工具 Console 中 `todos:` 数组与页面增删、状态变化一致的截图。

代码沿用 W10 的 `w7-todos` 本地存储 key，历史数据会自动加载。若需要空白演示，可先在页面中自行删除或清空旧任务。

## 说明

在当前开发环境，`useEffect` 会在 todos 更新后打印 `todos:` 数组，便于对照 UI 数据一致性；生产构建不打印该日志。现有 Vitest 单测用于验证核心业务纯函数；UI 操作需在浏览器手动验证。

## 从 W10 覆盖到 W11 时的注意事项

覆盖压缩包文件后，**删除旧文件 `src/main.ts`**（W11 入口为 `src/main.tsx`）。运行 `npm install` 以更新 React 依赖与锁文件。
