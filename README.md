# Web Week 09 · Todo TypeScript

## 环境与运行

Windows PowerShell（安装 Node.js 18+ 后）：

```powershell
npm install
npm run typecheck
npm run test
npm run build
```

双击 `index.html`，或使用本地静态服务器打开。`npm run build` 会生成 `dist/` 下的 JavaScript 文件，供网页加载。

为了和第 8 周已有任务衔接，页面继续读取原来的 localStorage 键 `w7-todos`。无效或损坏的数据被忽略。

## 源码结构

- `src/todo.ts`：`Todo` 接口、纯业务函数、数据转换和安全校验
- `src/main.ts`：事件委托、DOM 收窄与界面交互
- `tests/todo.test.ts`：五项基础测试参考用例
- `tests/ai-review.test.ts`：有效断言和边界修补测试
- `verify.mjs`：无需额外测试框架的业务自检脚本，使用 `npm run build` 后执行 `node verify.mjs`

## 业务契约

- 合法文本经 `trim()` 后非空，最长 120 个字符。
- 空字符串、纯空格、`null`、超长文本、重复 ID：不新增任务。
- 允许不同任务使用相同文本，但 ID 必须不同。
- 切换不存在的 ID：保持数据不变，不抛错。
- 使用纯函数返回新数组，不改变传入数组。
- `dataset.id` 转换前必须非空且为十进制数字字符串，转换后还需安全正整数校验。
- `localStorage` 内容无效时安全回退空数组。

## 截图提醒

本课程要求使用你本机执行 `npm run test` 的真实全绿终端截图；示例测试文件不等于独立手写测试的证据。
