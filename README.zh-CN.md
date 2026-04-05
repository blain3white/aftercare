[English](./README.md) | 简体中文

# Aftercare

Aftercare 是一个通用的项目善后队列引擎。

它把主 build 完成之后才冒出来的那些事，比如 bug fix、小型测试、代码审查跟进、部署任务，收进一条更小、更干净、文件驱动的工作层里，而不是继续塞进一个越来越臃肿的主会话。

它不是新的 roadmap 工具，也不是要替代你的 build workflow。它做的事情很简单：在主线构建结束之后，帮你把项目真正收干净。

## 为什么要做它

项目交付以后，通常还会持续冒出这些“小但真实”的工作：

- QA 或验收时发现的问题
- UI 和交互边角修复
- 补验证、补检查、补文档
- code review 的后续处理
- 发布和部署收尾
- 当前 ticket 还没做完时又冒出来的新 ticket

如果没有一条专门的善后通道，大家通常会退回到下面几种做法：

- 把收尾工作继续塞在主会话里，最后主线叙事越来越脏
- 不断多开新 session，但每个 session 都要重新灌上下文
- 只维护一份 todo 或 issue 列表，但执行状态和真实动作越来越脱节

Aftercare 给这些工作一个稳定的落点。只要你的 build 过程会留下文档、代码、计划、验证记录这类 artifact，它就能很好地工作。不管你的流程更像 roadmap-driven、spec-driven，还是 pipeline-driven，它都适配。

## 它和其他方式怎么比

| 方式 | 优点 | 缺点 |
| --- | --- | --- |
| 全塞进主会话 | 上手最快 | 主线历史会被污染，后面越来越难回看真正构建了什么 |
| 多开很多独立 session | 隔离感更强 | 反复补上下文，历史碎片化，很容易丢掉当前队列状态 |
| 只维护 todo 或 issue 列表 | 简单、熟悉 | 执行流弱，队列状态弱，文档和实际动作容易漂移 |
| Aftercare | 善后通道干净、队列状态持久、可以随时加 ticket、历史更可追溯 | 需要一层很轻的 runtime 和一次安装步骤 |

这个取舍是刻意的：Aftercare 用一点点结构，换来长期更干净的项目状态。

## 安装

Aftercare 目前自带一方安装器，支持这些主流 agent 宿主：

- Codex
- Claude Code
- Cursor
- Gemini
- Antigravity

### 快速安装

推荐直接使用交互式安装：

```bash
npx aftercare-installer@latest
```

显式安装示例：

```bash
npx aftercare-installer@latest --host codex --scope global
npx aftercare-installer@latest --host codex --scope project --target /path/to/project
npx aftercare-installer@latest --host claude --scope global
```

卸载：

```bash
npx aftercare-installer@latest uninstall --host codex --scope global
```

如果你正在开发 Aftercare，本地脚本也仍然可用：

```bash
npm run aftercare:install-skill
npm run aftercare:uninstall-skill
```

### 安装后验证

对 Codex 来说，安装好的 skill bundle 应该出现在 `$CODEX_HOME/skills` 或 `~/.codex/skills` 下。

然后在任意项目仓库里，可以直接使用这些命令：

- `Use $aftercare to initialize this repo`
- `Use $ac-help to show the command surface`
- `Use $ac-add to add a queued ticket`

如果是全局安装，使用流程本身不变：

- runtime 仍然会把 `.aftercare/` 写进目标项目仓库
- 一个新项目的第一步仍然是 `init-repo`

### 从源码安装，仅用于开发

如果你是在开发 Aftercare 本身，才需要直接使用仓库：

```bash
npm install
npm run aftercare:install-skill
```

### 可选：丢给另一个 Agent 安装

```text
请帮我在这台机器上为 Codex 安装 Aftercare。

要求：
1. 运行 npx aftercare-installer@latest --host codex --scope global。
2. 验证 Aftercare skill bundle 已经出现在 $CODEX_HOME/skills 或 ~/.codex/skills 下。
3. 告诉我实际安装路径。
4. 再告诉我进入项目仓库后第一条该用的命令。

不要修改无关文件。
```

## 最简单的使用路径

### Skill 路径

1. 先安装 skill。
2. 在项目仓库里对模型说：`Use $aftercare to initialize this repo`。
3. 随时加 ticket，比如：`Use $ac-add to add a P1 fix ticket for mobile CTA wrapping`。
4. 让队列跑起来：`Use $ac-run-loop to process the queue`。
5. 把结果摘要回写：`Use $ac-sync to write the summary back into the project`。
6. 如果同一个问题验收没过，就说：`Use $ac-reopen AC-0003 because acceptance failed on mobile layout`。

在支持 slash command 呈现的宿主里，这些显式 skill 也可能显示成 `/ac-add`、`/ac-list`、`/ac-run-loop` 这样的命令。

### CLI 路径

```bash
npm run aftercare:init-repo
node ./bin/aftercare-tools.cjs add-ticket --root . --title "Fix mobile CTA wrapping" --type fix --priority P1 --area ui
node ./bin/aftercare-tools.cjs add-ticket --root . --title "Run checkout smoke test" --type test --priority P1 --area qa
node ./bin/aftercare-tools.cjs add-ticket --root . --title "Review release diff" --type review --priority P2 --area code
npm run aftercare:run-loop
npm run aftercare:sync-project
```

默认闭环其实非常简单：

`随时 add -> run-loop -> 验收不过就 reopen -> 再 run-loop -> sync-project`

## 一个队列里可以放什么

一个共享队列里可以混放这些 ticket 类型：

- `fix`
- `test`
- `review`
- `deploy`

这意味着轻量修复和轻量测试完全可以揉在一起跑。如果测试或部署任务变得更重、更贵、更敏感，就单独建一个文件夹，给它一个独立的 Aftercare 工作空间。

## 它怎么保存项目真相

Aftercare 是文件驱动的。核心运行时文件是：

- `.aftercare/OVERVIEW.md`，用来描述项目总览
- `.aftercare/STATE.md`，用来描述当前运行状态
- `.aftercare/tickets.jsonl`，作为队列真相源
- `.aftercare/history/events/events.jsonl`，作为 append-only 生命周期历史
- `.aftercare/queue-view.json`，作为派生出来的队列视图

这也是它为什么能跨 session 持续工作，而不是依赖一段很长的聊天记录。

## 核心规则

- 队列是非抢占式的
- 同一时间只允许一个 ticket 处于 `in_progress`
- 当前有活跃 ticket 时，仍然可以继续新增 ticket
- 选择顺序是 `force-next -> P0 -> P1 -> P2 -> FIFO`
- `pick-next` 只推荐，不认领
- `start <id>` 才是显式认领边界
- `force-next <id>` 会把某条排队中的 ticket 变成下一条，但不会打断当前工作
- `reopen <id>` 适合同一个问题需要再修一轮时使用
- `blocked`、`deferred`、`cancelled` 不参与自动挑选

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `init-repo` | 在当前仓库初始化 `.aftercare/` |
| `add-ticket` | 新增一个排队中的 ticket |
| `list` | 查看当前队列视图 |
| `pick-next` | 推荐下一条 ticket，但不认领 |
| `start <id>` | 显式认领某条 ticket |
| `force-next <id>` | 强制把某条排队中的 ticket 提升为下一条 |
| `reopen <id>` | 把已结束 ticket 重新放回 `queued` |
| `run-loop` | 持续处理队列，直到空或遇到阻塞 |
| `sync-project` | 把最新 Aftercare 摘要回写到项目记忆里 |

完整命令面可以用 `npm run aftercare:help` 查看。

## 它最适合谁

如果你已经有一套 build workflow，但又总是在交付后被大量零碎收尾任务拖住，Aftercare 就很适合你。它特别适合那些主线构建已经够清晰、但你不想让主会话最后演变成一条无休止修修补补线程的项目。
