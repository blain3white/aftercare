[English](./README.md) | 简体中文

# Aftercare

Aftercare 是一个面向交付后阶段的善后操作层，用来把零碎修复、补验证、
收尾整理和状态回收，从主 build 流里拆出来，变成一套可持续、可追溯、
文件驱动的工作流。

它关注的是交付之后留下来的事情，而不是主线构建本身。

Aftercare 是一个队列引擎，不是单一业务队列。
它不只是修小 bug 的工具，而是给某一个工作域提供一条可复用的项目善后队列。

## 为什么要做它

项目交付以后，通常还会持续冒出很多“小但真实”的事情：

- QA 发现的问题
- 验收时的新 ticket
- UI 和交互边角问题
- 缺失的验证和补文档
- 需要继续追踪但不值得重开主线规划的小修复

如果这些事情继续堆在主 build 上下文里，会出现几个问题：

- 主线叙事变脏，后面很难回看“真正构建了什么”
- 每次处理小修复都要重新捞上下文
- 历史状态不稳定，容易依赖聊天记忆
- 当前状态、历史状态、待处理队列混在一起

Aftercare 的目标，就是把这些交付后的善后工作收进一个更小、更干净、
更持久的操作层里。

这个善后工作域可以是：

- 小修复
- 轻量测试和验证
- 代码审查跟进
- 部署或发布任务
- 需要独立隔离的发布或部署工作空间

## 它怎么工作

Aftercare 的设计中心不是“谁来执行”，而是“build 之后留下了什么”。

它遵循这条顺序：

1. scan
2. normalize
3. overview
4. state
5. history
6. queue
7. execution handoff

也就是说，它先建立项目的稳定认知，再管理善后队列，而不是一上来就把
自己做成一个 ticket 盒子。

更重要的是，Aftercare 的队列模型是可复用的。
一个工作空间可以把小 bug 和轻量测试揉在一起；另一个工作空间也可以专门
只做大型测试或发布准备。模型不变，工作域可以变。

## 读写边界

Aftercare 更稳的工作方式是“读文件，写 runtime”。

- 理解项目当前真相时，直接读文件
- 变更队列状态时，走 runtime
- 这样既保留了分析灵活性，也能保证状态写入一致

通常优先读取这些文件：

- `.aftercare/OVERVIEW.md`
- `.aftercare/STATE.md`
- `.aftercare/tickets.jsonl`
- `.aftercare/history/events/events.jsonl`
- 相关代码、文档、规划文件

而 `init-repo`、ticket 状态流转、`summary`、`sync-project` 这些写操作，
则应该交给 runtime。

## 它现在已经具备的功能

当前版本已经有一条真实可用的队列生命周期闭环：

- 初始化 `.aftercare/` 运行时目录和基础文件
- 生成并维护 `.aftercare/STATE.md`
- 维护 `tickets.jsonl` 作为队列真相源
- 允许随时添加 ticket，不会打断当前正在进行中的 ticket
- 原生支持 `fix`、`test`、`review`、`deploy` 四类 ticket 混在同一个队列里
- 按 `force-next > P0 > P1 > P2 + FIFO` 推荐下一个待处理 ticket
- 保持单活跃模型
- 通过 `start <id>` 显式认领 ticket
- 支持 `force-next <id>` 和 `add-ticket --force-next true` 这两种非抢占式置顶方式
- 支持手动状态流转
  - `blocked`
  - `done`
  - `deferred`
  - `cancelled`
- 记录 append-only 生命周期事件
- 生成面向操作的队列视图
- 生成 summary，并把结果回写到项目主记忆
- 提供 `run-next` 和 `run-loop` 作为过渡执行辅助

它现在已经支持一种很实用的共享方式：

- `fix`、`test`、`review`、`deploy` 四类 ticket 可以放在同一个队列里
- single-active 模型会保证它们串行消耗资源
- 更重或更敏感的工作域，也可以放到独立文件夹里的单独 Aftercare 工作空间中

## 把它安装成 Skill

Aftercare 现在自带一个手写的一方安装器。
它安装的不是单个 skill，而是一组 skill：通用入口 `aftercare`，再加上 `ac-add`、`ac-list`、`ac-force-next`、`ac-sync` 这类显式 command skill。
当前只支持主流宿主：

- Claude Code
- Codex
- Cursor
- Gemini
- Antigravity

推荐顺序是：

1. 先走平台原生的 skill 安装路径
2. 再用仓库自带安装器把 skill 复制到对应原生目录
3. 第三方安装平台可以兼容，但不作为主路径

推荐安装命令：

```bash
npm run aftercare:install-skill
```

这条命令现在会直接进入一个很轻的交互式安装流程，依次询问：

- 要安装到哪个宿主
- 是全局安装还是项目内安装
- 如果是项目内安装，目标项目路径是什么

常用显式安装方式：

```bash
npm run aftercare:install-skill -- --host codex --scope global
npm run aftercare:install-skill -- --host claude --scope project --target /path/to/project
npm run aftercare:install-skill -- --host all --scope project --target /path/to/project
```

推荐卸载命令：

```bash
npm run aftercare:uninstall-skill
```

常用显式卸载方式：

```bash
npm run aftercare:uninstall-skill -- --host codex --scope global
npm run aftercare:uninstall-skill -- --host claude --scope project --target /path/to/project
```

卸载器只会移除 Aftercare 自己这组 skill 目录，不会误删别的 skill。

安装器会写入这些宿主原生 skill 根目录：

- Claude Code 全局：`~/.claude/skills/`
- Codex 全局：`$CODEX_HOME/skills/` 或 `~/.codex/skills/`
- Cursor 全局：`~/.cursor/skills/`
- Gemini 全局：`~/.gemini/skills/`
- Antigravity 全局：`~/.gemini/antigravity/skills/`
- Claude Code 项目内：`<project>/.claude/skills/`
- Codex 项目内：`<project>/.agents/skills/`
- Cursor 项目内：`<project>/.cursor/skills/`
- Gemini 项目内：`<project>/.gemini/skills/`
- Antigravity 项目内：`<project>/.gemini/antigravity/skills/`

安装器会把整组 Aftercare skill 目录写进去，包括 `aftercare`、`ac-help`、`ac-init`、`ac-add`、`ac-list`、`ac-show`、`ac-pick-next`、`ac-start`、`ac-force-next`、`ac-reopen`、`ac-block`、`ac-done`、`ac-defer`、`ac-cancel`、`ac-run-next`、`ac-run-loop`、`ac-summary`、`ac-sync`。

`--host auto` 会检测本机上已经存在的宿主环境；如果没有检测到，就默认回落到 Codex。

安装完成后，就可以直接和模型交互：

- "Use $aftercare to initialize this repo"
- "Use $aftercare to add a P1 ticket for mobile CTA wrapping"
- "Use $ac-add to add a P1 test ticket for checkout smoke verification"
- "Use $ac-force-next AC-0007"
- "Use $ac-list to show the current queue"
- "Use $ac-pick-next to recommend the next ticket"
- "Use $ac-done AC-0003 because it is verified"
- "Use $ac-sync to regenerate the summary"
- "Use $ac-help to show the command surface"
- "Use $ac-start AC-0007"
- "Use $ac-force-next AC-0008"
- "Use $ac-reopen AC-0003 because acceptance failed"

在支持 slash command 呈现的宿主里，这些显式 skill 也可能直接显示成 `/ac-add`、`/ac-list`、`/ac-force-next` 这类形式。

如果是全局安装，流程本身不用改，变化只在 skill 的代码位置：

- 运行时脚本在全局 skill 目录里
- 目标 repo 仍然是你当前正在操作的项目
- `.aftercare/` 仍然写在目标 repo 内
- 一个新 repo 的第一步仍然是 `init-repo`

## 它最重要的行为规则

- 队列是非抢占式的
- `pick-next` 只推荐，不认领
- `force-next <id>` 或 `add-ticket --force-next true` 会把某条排队中的 ticket 变成下一条，但不会打断当前进行中的 ticket
- `reopen <id>` 可以把已经完成、阻塞、延后或取消的 ticket 重新放回 `queued`，适合验收打回后的二次修复
- `start <id>` 才是显式 claim 边界
- `blocked / deferred / cancelled` 不参与自动挑选
- 你可以在当前 ticket 进行中时继续添加新的 ticket
- 同一个共享队列里可以混放 `fix`、`test`、`review`、`deploy`
- 当前 ticket 结束后，Aftercare 再按优先级和 FIFO 选择下一条

## 队列工作空间

更准确地说，Aftercare 是一个可复用的队列引擎。

- 一个项目可以只保留一个 `.aftercare/`，同时管理小修复和轻量测试
- 一个大型测试域可以单独开自己的工作空间
- 一个发布或部署域如果需要硬隔离，也可以单独开自己的工作空间

也就是说：

- 模型是通用的
- 队列空间可以按工作域拆分
- 每个空间维护自己的状态、历史和执行上下文

## 最简单的使用流程

大多数时候，面向用户的路径应该简单到只剩这几步：

```bash
npm run aftercare:init-repo
node ./bin/aftercare-tools.cjs add-ticket --title "Fix mobile CTA wrapping" --type fix --priority P1 --area ui --project aftercare
node ./bin/aftercare-tools.cjs add-ticket --title "Run checkout smoke test" --type test --priority P1 --area qa --project aftercare
node ./bin/aftercare-tools.cjs add-ticket --title "Review release diff" --type review --priority P2 --area code --project aftercare
node ./bin/aftercare-tools.cjs run-loop . --simulate done --max-runs 10
node ./bin/aftercare-tools.cjs sync-project .
```

默认闭环就是：

`随时 add -> run-loop -> 验收不过就 reopen -> 再 run-loop -> sync-project`

只有当你想手动操作队列时，才需要再去用 `list`、`pick-next`、`start`。

如果某条 ticket 跑完了，但验收没过，优先重开同一条 ticket：

```bash
node ./bin/aftercare-tools.cjs reopen AC-0003 . --reason "Acceptance failed on mobile layout" --force-next true
```

同一个问题的二次修复，用同一个 ticket。
只有当验收暴露的是另一个新问题时，才新建 ticket。

## 如果你想用更省事的过渡模式

当前也可以直接运行：

```bash
node ./bin/aftercare-tools.cjs run-next . --simulate done
node ./bin/aftercare-tools.cjs run-loop . --simulate done --max-runs 10
```

这条路径会自动：

- 选择下一条 ticket
- 开始处理
- 生成 context package
- 生成 run result
- 更新 ticket 状态

但要注意：

- 这仍然是过渡辅助模式
- 当前默认是模拟执行，不是真正的下游 adapter 执行
- Aftercare 现在的产品中心仍然是 overview、state、history 和 queue，而不是执行引擎

## 当前命令一览

- `init-repo`
- `add-ticket`
- `list`
- `show <id>`
- `pick-next`
- `start <id>`
- `force-next <id>`
- `reopen <id>`
- `block <id>`
- `done <id>`
- `defer <id>`
- `cancel <id>`
- `run-next`
- `run-loop`
- `summary`
- `sync-project`

## 显式 Command Skills

通用路由入口仍然是 `aftercare`，但现在这组 bundle 还额外提供了显式 command skill：

- `ac-help`
- `ac-init`
- `ac-add`
- `ac-list`
- `ac-show`
- `ac-pick-next`
- `ac-start`
- `ac-force-next`
- `ac-reopen`
- `ac-block`
- `ac-done`
- `ac-defer`
- `ac-cancel`
- `ac-run-next`
- `ac-run-loop`
- `ac-summary`
- `ac-sync`

如果你希望它像一组明确的 slash command / command skill 一样使用，而不是每次都先走通用的 `$aftercare` 路由，这一层会更顺手。

## 它适合什么样的 build workflow

Aftercare 不是为某一个具体 build skill 私有定制的。
它更适合那些会留下明确 artifacts 的 build workflow，例如：

- roadmap-driven
- spec-driven
- pipeline-driven
- hybrid

只要一个 build workflow 会产出这些东西，Aftercare 就很好接：

- PRD
- roadmap
- spec
- state
- review notes
- release notes
- summary
- code and file-level evidence

这也是为什么它很适合和常见的 build skill 搭配使用，包括：

- GSD 这一类 roadmap / phase 驱动流程
- Superpowers 这一类 spec / design / execution 流程
- 其他会持续产出 build artifacts 的工作流

关键点不是工具名，而是：

- 有没有稳定 artifact
- 能不能扫描 source of truth
- 能不能把当前状态和历史状态分开维护

## 当前边界

当前版本已经把“队列生命周期”做成了真闭环，但还有几件事还没进入最终形态：

- 真正的 adapter 执行层还没完成
- context package 和 run result 的标准化还会继续增强
- 更完整的 scan / overview 自动生成能力还会继续扩展
- summary 和 mainline sync 还会继续变强

如果你现在开始使用，可以把它理解成：

一个已经能可靠管理交付后 ticket 生命周期、状态投影、事件历史和摘要回收的
Aftercare 基座。

## Smoke Demo

仓库里已经附带了一个面向 Codex 的端到端演示样例：
[smoke/codex-treasure-dash](./smoke/codex-treasure-dash/README.md)。

它包含：

- 一个可运行的小游戏
- 一个项目内 Aftercare skill bundle 安装样例
- 一份真实生成的 `.aftercare/` 状态和事件历史
- 一次完整走完的 `add -> start -> done -> sync-project` 流程

## 阅读顺序

如果你是第一次看这个仓库，建议按这个顺序读：

1. [README.zh-CN.md](./README.zh-CN.md)
2. [README.md](./README.md)
3. [PRD](./.planning/PRD.md)
4. [项目状态](./.planning/STATE.md)
5. [信息架构](./references/information-architecture.md)
6. [文件协议](./references/file-protocol.md)
7. [命令参考](./commands/aftercare/command-reference.md)
8. [Skill 包](./skills/aftercare/SKILL.md)
9. [Codex Smoke Demo](./smoke/codex-treasure-dash/README.md)
