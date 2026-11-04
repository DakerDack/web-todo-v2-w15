# Web Week 10 · Todo V3.0（Vite + TypeScript）

## 环境要求

- Node.js 18 或更高版本（当前课程环境可使用 Node.js 24）
- npm

## 安装与运行

```powershell
npm install
npm run dev
```

Vite 启动后会在浏览器中打开开发页面。停止开发服务器可在终端按 `Ctrl + C`。

## 工程检查命令

```powershell
npm run typecheck
npm run test
npx eslint src/
npm run format:check
npm run build
```

- `npm run typecheck`：执行 TypeScript 严格类型检查。
- `npm run test`：运行 Vitest 单元测试。
- `npx eslint src/`：检查源代码，复杂度阈值为 10，最大嵌套深度为 3，禁止显式 `any`。
- `npm run format:check`：检查 Prettier 格式。
- `npm run build`：先执行 `tsc --noEmit`，通过后再执行 `vite build`。
- `npm run preview`：本地预览生产构建结果。

## 源码结构

- `index.html`：Vite HTML 入口。
- `src/main.ts`：页面交互、事件委托、筛选和 DOM 更新。
- `src/todo.ts`：Todo 类型、纯业务函数、数据转换和校验。
- `tests/todo.test.ts`：五项基础单元测试。
- `tests/ai-review.test.ts`：七项边界与断言审查测试。
- `vite.config.ts`：Vite 开发服务器配置。
- `.eslintrc.cjs`：ESLint 规则配置。
- `.prettierrc.json`：Prettier 格式配置。
- `tsconfig.json`：TypeScript 严格类型配置。

## 保留的业务规则

- 合法任务文本经 `trim()` 后非空，最长 120 个字符。
- 空字符串、纯空格、`null` 和超长文本不能添加任务。
- 允许不同任务使用相同文本，但任务 ID 必须不同。
- 不存在的 ID 不会影响已有任务状态。
- 业务函数通过返回新数组更新状态，不直接修改传入数组。
- `dataset.id` 必须是十进制数字字符串，转换后还需通过安全正整数校验。
- 本地存储数据无效或损坏时，页面安全回退为空数组。
- 原有 `localStorage` 键 `w7-todos` 保持不变，便于沿用之前版本的数据。
- 添加、编辑、删除、状态切换、筛选和清除已完成任务功能均保留。

## 版本说明

W10 在 W9 TypeScript 项目上完成 Vite 工程迁移，新增 ESLint 与 Prettier 配置。业务函数和两组现有测试用例保持不变；页面入口改为由 Vite 加载 `src/main.ts`。事件委托中的动作处理被提取为独立函数，以减少嵌套层级，删除、编辑、取消编辑和普通任务状态切换的处理顺序保持原样。

## 截图提醒

请保留本机真实运行的以下终端截图：

1. `npm run build` 成功，证明 TypeScript 检查和 Vite 生产构建均通过。
2. `npx eslint src/`，证明 0 error 且 warning 不超过 3。
3. `npm run test`，证明原有 12 项测试全部通过。
4. 如报告需要，补充 `npm run dev` 启动后的 Todo 页面截图。
