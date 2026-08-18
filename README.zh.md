# dsh-custom-commands

Codex / Claude Code 风格的**自定义斜杠命令**插件（[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI）。把一条命令写成一个 Markdown 文件（前置 frontmatter + prompt 模板正文），在输入框敲 `/` 就能从选择器里选中，选中后**把模板正文插入草稿**。

```text
/review        →  请审查 git diff，按严重程度列出风险点，并给出修复建议。
```

命令只由你本机维护，插件不读取工作区里命令文件以外的任何内容。

[English](README.md) · **简体中文**

---

## 目录

- [功能](#功能)
- [安装](#安装)
- [使用](#使用)
- [命令文件格式](#命令文件格式)
- [配置](#配置)
- [已知限制](#已知限制)
- [项目结构](#项目结构)
- [开发](#开发)
- [许可证](#许可证)

## 功能

- **`/` 触发选择器**：输入 `/` 弹出命令列表，与 DSH 内置命令（`/goal`、`/plan` …）分组共存，互不冲突。
- **目录导航模型**：命令来自三个来源，同名时**项目级覆盖全局级**——项目 `.dsh/commands` > 配置的 `commandsDirs` > 全局 `~/.dsh/commands`。
- **本地过滤**：命令列表每会话拉取一次（30 秒 TTL），逐键在浏览器本地按名字过滤（精确 > 前缀 > 子串 > 紧凑子序列），目录按名字排序。
- **真实文本插入**：选中后草稿里就是可读的模板正文，不是 chip；可继续照常编辑。
- **frontmatter 元数据**：`description` 显示在选择器里，`argument` 作为 hint 提示该命令期望的参数。
- **模板变量**：正文支持 `$ARGUMENTS` / `$@`（全部参数）、`$1`…`$9`（第 N 个参数）、`$$`（字面 `$`）。解析逻辑为纯函数、单测覆盖，为后续内联参数替换铺路。

## 安装

从源码构建后安装到目标 profile（以 `web` 为例）：

```sh
cd dsh-custom-commands
npm install
npm run build
npm pack                                    # 生成 dsh-custom-commands-0.1.0.tgz
dsh plugin --profile web add ./dsh-custom-commands-0.1.0.tgz
```

> 一定要装 **tarball**（`*.tgz`），不要 `dsh plugin --profile web add ./dsh-custom-commands` 直接装目录——目录方式会把源码 `node_modules` 一起带进 profile，触发「重复实例」问题（见下文故障排查）。

安装后**重启 `dsh web`**（host 与浏览器 client 同时加载）。卸载：

```sh
dsh plugin --profile web remove dsh-custom-commands
```

> 发布到 npm 后可直接 `dsh plugin --profile web add dsh-custom-commands`。

## 使用

1. 在任意位置新建命令文件，例如全局 `~/.dsh/commands/review.md`：

   ```markdown
   ---
   description: 审查最近的改动
   argument: 要审查的文件/目录
   ---
   请审查 git diff（$ARGUMENTS），按严重程度列出风险点，并给出修复建议。
   ```

2. 在 Web 输入框输入 `/`，选择器会列出 `review`（及 DSH 内置命令）。

3. 选中后，`/review` 被替换为模板正文，继续编辑并发送即可。

项目级命令放在 `<workspace>/.dsh/commands/*.md`，同名时覆盖全局命令。

## 命令文件格式

```markdown
---
description: 一行说明（显示在选择器里）
argument: 参数说明（作为 hint 显示；存在即视为该命令接受参数）
---
模板正文，支持 $ARGUMENTS / $@ / $1…$9 / $$
```

- frontmatter 块可选；缺省时整个文件就是模板正文。
- 文件名（去掉 `.md`）即命令名；只识别普通 `*.md` 文件。
- `description` 与 `argument` 之外的前置键会被忽略。

## 配置

覆盖字段只需在 profile 的 `cordis.patch.yml` 里按 id 覆盖 `config`：

```yaml
- id: dsh-custom-commands
  config:
    maxCommands: 500       # 每个工作区发现的命令数上限（默认 500）
    commandsDirs: []       # 额外扫描的命令目录（按顺序，同名覆盖全局）
```

`commandsDirs` 之外，插件始终扫描项目 `.dsh/commands` 与全局 `$DSH_HOME/commands`（`DSH_HOME` 未设置时回落到 `~/.dsh`）。

## 已知限制

- **内联参数暂不替换**：rc.7 的斜杠管线把触发 token 限制为「不含空格的单个 token」，`/review foo` 里的 `foo` 在选择器路径里不可见，且 `{ claim }` 语义是「执行命令并清空草稿」而非「插入文本」。因此当前版本在选中时把 `$ARGUMENTS` / `$N` 展开为空串，参数请**在插入后的模板正文里直接填写**。`expandCommandBody` 已完整实现并测试，待管线提供可见参数后即可打开替换。
- 命令列表按会话缓存 30 秒；改动命令文件后等待缓存过期或刷新页面。

## 项目结构

```
dsh-custom-commands/
├── src/
│   ├── index.ts        # host 入口：customCommands Remote 服务、Typert manifest、Config schema
│   ├── contract.ts     # zod 线契约 + 调用描述符（host/client 共享同一套）
│   ├── commands.ts     # 纯函数：frontmatter 解析、query 切分、模板变量展开
│   ├── discover.ts     # 工作区命令发现（node:fs，best-effort）
│   ├── runtime.ts      # TypertRemoteService('customCommands')：list(agent)
│   ├── typert.ts       # 手写 host Typert manifest
│   └── types.ts        # ResolvedConfig
├── src/client/
│   ├── index.ts        # client 入口：挂载 Remote + 注册 '/' 触发源
│   ├── remote.ts       # client Typert Remote 贡献 + 命名空间类型
│   ├── search.ts       # 命令名打分排序（纯函数）
│   └── source.ts       # '/' 触发源：候选、缓存、onPick 插入模板
├── cordis.patch.yml
├── dsh.plugin.json
└── tests/              # vitest 单测（commands/search/contract/discover）
```

## 开发

```sh
npm install
npm run check     # typecheck + test + build
npm run test
npm run build
```

开发环境默认使用 npm registry 上发布的 `@deepseek-ai/*` 类型包（`0.1.0-rc.7`）做类型检查；如本地 harness 版本不同，请相应调整 `devDependencies` 的版本号。`lib/` 构建产物由 `npm run build` 生成，profile 安装无需运行包构建脚本。

## 故障排查：装了但 `/` 里没有命令

最常见原因是**重复实例**：插件的 `node_modules` 里一旦存在 `@deepseek-ai/*` 副本，运行时 `@deepseek-ai/dsh-typert-protocol` 就会就近命中这份副本，而不是 host 共享的那份，导致 `customCommands` 服务注册不上、选择器列表为空。

DSH 为树外插件内置了「healed 回退目录」`$DSH_HOME/profiles/node_modules`（每个 `@deepseek-ai/*` 一个指向 dsh 安装处的 junction）。插件**不应**自带这些依赖；一旦自带，就近解析会赢过回退目录，变成重复实例。

自查与修复：

```powershell
# 1) 查看安装后的插件是否带 @deepseek-ai 副本
Test-Path "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-custom-commands\node_modules\@deepseek-ai"

# 2) 若是 True，删除它，让解析落到 healed 回退目录
Remove-Item -Recurse -Force "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-custom-commands\node_modules\@deepseek-ai"

# 3) 重启 dsh web，浏览器 Ctrl+Shift+R
```

> 根因：`npm install` 会把 `devDependencies` 里的 `@deepseek-ai/*` 装进**源码目录**的 `node_modules`；用 `link:`（或某些 `file:`）方式安装时，会把这份 node_modules 一起带进 profile。`npm pack` 生成的 tarball 因 `files` 字段不含 node_modules 是干净的，但安装后仍建议按上面第 1、2 步确认一次。

## 许可证

MIT，见 [LICENSE](LICENSE)。
