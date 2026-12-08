# 贡献

## 开始之前

需要 Node 24 和 npm。

```sh
npm ci
npm run check
npm test
```

改动界面时再运行 `npm run test:studio:browser`（需要先执行 `npx playwright install chromium`）。

## 提交

- 一个改动只解决一个问题，说明用户遇到了什么、改了什么、怎么验证的。
- 提交信息用 `类型: 说明` 的格式，例如 `fix: keep the draft when a save conflicts`。常用类型：`feat`、`fix`、`docs`、`test`、`refactor`、`chore`。
- 不要提交自己的模式库、`.env`、访问令牌或日志。
- 借用第三方代码时核对许可证，并在 `THIRD_PARTY_NOTICES.md` 里登记。
