# Agent Notes

## 项目概览

Aftercare 是一个通用的项目善后队列引擎。

它处理主 build 完成之后出现的收尾工作，把这类工作从主开发上下文中拆出来，放进一个更小、更干净、文件驱动的运行层。

当前原生支持的 ticket 类型：

- `fix`
- `test`
- `review`
- `deploy`

核心运行方式：

- 队列是非抢占式的
- 同一时间只允许一个 ticket 处于 `in_progress`
- 可以在当前 ticket 执行期间继续新增 ticket
- 自动选择顺序为 `force-next -> P0 -> P1 -> P2 -> FIFO`

## 关键目录

- `bin/`
  - CLI/runtime 实现，核心入口是 `bin/aftercare-tools.cjs`
- `skills/`
  - skill bundle 与内置脚本副本
- `tests/`
  - Node test 用例
- `references/`
  - 文件协议、信息架构、运行约束
- `workflows/`
  - 面向 agent 的流程说明
- `.aftercare/`
  - 运行时状态与历史

## 关键文件

- `.aftercare/OVERVIEW.md`
  - 项目总览
- `.aftercare/STATE.md`
  - 当前运行状态
- `.aftercare/tickets.jsonl`
  - 队列真相源
- `.aftercare/history/events/events.jsonl`
  - append-only 生命周期历史
- `.aftercare/queue-view.json`
  - 派生队列视图
- `README.md`
  - 英文说明
- `README.zh-CN.md`
  - 中文说明

## 常用命令

```bash
npm run aftercare:init-repo
npm run aftercare:help
npm run aftercare:run-loop
npm run aftercare:sync-project
npm test
```

## 提交纪律

1. 每次提交前必须先跑测试。
   默认执行：
   `npm test`

2. 测试失败时，不要提交。
   先修复问题，或者明确说明失败原因和阻塞点。

3. 每次改动都必须原子化提交。
   一个 commit 只包含一个清晰、单一、可解释的逻辑改动。

4. 不要把无关改动混进同一个 commit。
   例如不要把 runtime 修复、README 重写、安装器修改、测试重构混在同一次提交里，除非它们本身就是同一个逻辑单元。

5. 行为变更时，同步更新测试和文档。

## 工作约定

- 优先保持 `.aftercare/STATE.md` 与真实队列状态一致
- 改 runtime 时，注意同步 `skills/aftercare/scripts/aftercare-tools.cjs`
- 修改命令行为时，优先检查 `tests/`、`README*`、`references/`、`workflows/` 是否需要一起更新
