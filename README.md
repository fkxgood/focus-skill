# Focus Skill

Focus 是一组给 AI 编程助手使用的“范围控制”规则。它的目标不是让模型少做正事，而是让模型停止主动加戏：不擅自重构、不擅自加依赖、不擅自扩散改动、不把一个小需求写成一套框架。

项目仓库：`https://github.com/fkxgood/focus-skill`

## 你会得到什么

Focus 安装后会把一组约束规则放进常见 AI 编程工具中，让助手在准备扩大改动范围时先收住。

| 能力 | Focus 的要求 |
| --- | --- |
| 范围控制 | 只改用户明确要求的文件、模块、行为 |
| 实现策略 | 默认使用最短、最直接、最少依赖的方案 |
| 不确定场景 | 先问，而不是自行假设用户还想要更多 |
| 过度工程拦截 | 识别无关重构、新抽象、新文件、无意义注释、防御式代码堆叠 |
| 交付习惯 | 说明改了什么、为什么够用、怎么验证 |

## 适合哪些场景

- 你经常让 AI 修一个小 bug，结果它改了半个项目。
- 你希望 AI 保持 Staff Engineer 风格：少动、准动、只动该动的。
- 你维护的是已有项目，不希望 AI 顺手调整架构、格式、依赖或测试策略。
- 你需要给团队统一一套“不要过度工程”的 AI 使用规范。

不适合的场景也很明确：如果你明确要求“完整重构”“补齐测试矩阵”“写详细文档”“设计新架构”，Focus 不应该阻止它完成这些要求。

## 安装方式

### 一键安装到已识别工具

```bash
npx focus-skill
```

常用参数：

```bash
npx focus-skill --all        # 安装到所有支持的项目路径
npx focus-skill --agents     # 一键安装到 Claude Code / Codex / OpenCode
npx focus-skill --agents --project  # 写入当前项目而不是用户目录
npx focus-skill --lang en    # 使用英文规则
npx focus-skill --list       # 查看支持的平台
```

### Claude Code / Codex / OpenCode 一键配置

```bash
npx focus-skill --agents
```

默认写入用户级 Skill 路径，重启正在运行的 AI 助手会话后生效。

| 平台 | 用户级路径 | 项目级路径 |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/focus/SKILL.md` | `.claude/skills/focus/SKILL.md` |
| Codex CLI | `~/.agents/skills/focus/SKILL.md` | `.agents/skills/focus/SKILL.md` |
| OpenCode | `~/.config/opencode/skills/focus/SKILL.md` | `.opencode/skills/focus/SKILL.md` |

只安装其中一个：

```bash
npx focus-skill --claude
npx focus-skill --codex
npx focus-skill --opencode
```

安装到当前项目：

```bash
npx focus-skill --agents --project
```

英文版本：

```bash
npx focus-skill --agents --lang en
```

### 手动复制

| 平台 | 复制到项目中的文件 |
| --- | --- |
| Claude Code Skill | `skills/focus/SKILL.md` -> `.claude/skills/focus/SKILL.md` |
| Cursor | `cursor/rules/focus.mdc` -> `.cursor/rules/focus.mdc` |
| Windsurf | `windsurf/rules/focus.md` -> `.windsurf/rules/focus.md` |
| Cline | `cline/focus.md` -> `.cline/rules/focus.md` |
| Codex CLI instructions | `codex/focus/SKILL.md` -> `AGENTS.md` |
| Codex CLI Skill | `codex/focus/SKILL.md` -> `.agents/skills/focus/SKILL.md` |
| OpenCode Skill | `opencode/focus/SKILL.md` -> `.opencode/skills/focus/SKILL.md` |
| Kiro | `kiro/steering/focus.md` -> `.kiro/steering/focus.md` |
| Aider | `aider/CONVENTIONS.md` -> `.aider/CONVENTIONS.md` |
| Continue | `continue/rules/focus.md` -> `.continue/rules/focus.md` |
| VS Code / Copilot | `vscode/copilot-instructions.md` -> `.github/copilot-instructions.md` |

## 规则版本

| 版本 | 位置 | 用途 |
| --- | --- | --- |
| Standard | `skills/focus/SKILL.md` | 默认中文完整规则，适合日常开发 |
| English | `skills/focus-en/SKILL.md` | 英文完整规则 |
| Lite | `skills/focus-lite/SKILL.md` | 更短，只保留核心约束 |
| Strict | `skills/focus-strict/SKILL.md` | 更强约束，适合对 diff 扩散敏感的项目 |

## 工作方式

Focus 的核心流程可以理解成四步：

1. 接到任务后先确认用户明确要求的范围。
2. 在现有代码中找最短路径，不主动引入新结构。
3. 发现需要越界时停下来说明原因，而不是直接改。
4. 交付前检查是否存在多余文件、抽象、注释、依赖或测试。

一个典型输出应该更像这样：

```text
已修复 login 按钮颜色，只改了 src/components/Button.tsx。
没有调整主题系统或新增测试，因为这次需求只要求颜色变更。
验证：npm test -- Button
```

而不是把按钮需求扩展成主题重构、组件拆分、样式系统迁移和测试框架调整。

## 项目结构

```text
bin/                         npx 安装入口
skills/                      Claude Skill 版本
codex/                       Codex CLI / AGENTS.md 版本
opencode/                    OpenCode Skill 版本
cursor/ rules/               Cursor 规则
windsurf/ rules/             Windsurf 规则
cline/                       Cline 规则
kiro/ steering/              Kiro steering 文件
aider/                       Aider conventions
continue/ rules/             Continue 规则
vscode/                      Copilot 指令
linter/                      PR 过度工程信号检查器
benchmark/                   行为评测和结果数据
docs/                        静态研究页和安装页
```

## Linter

Focus 附带一个零依赖 PR 检查器，用于发现常见过度工程信号。

GitHub Action 示例：

```yaml
name: Focus Lint
on: [pull_request]

jobs:
  focus-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: fkxgood/focus-skill/linter@main
        with:
          threshold: '6'
```

本地使用：

```bash
git diff main...HEAD | node linter/index.mjs --stdin
```

## 验证过的本地检查

当前仓库改造时使用过这些检查：

```bash
node bin/focus.mjs --help
node bin/focus.mjs --list
node bin/focus.mjs --all
tmp=$(mktemp -d); HOME="$tmp/home" node bin/focus.mjs --agents --lang en; rm -rf "$tmp"
node linter/index.mjs --stdin </dev/null
python3 -m py_compile benchmark/runner.py benchmark/analyze.py benchmark/metrics.py
python3 benchmark/runner.py --model sonnet-4 --all-conditions --scenario s1 --trial 1 --dry-run
npm pack --dry-run --json
```

## 设计边界

Focus 不负责替你判断产品方向，也不负责让 AI 拒绝用户明确提出的工作。它只约束一件事：当用户要求很小，AI 就不要主动把事情做大。

如果你需要更强的执行力，可以把 Focus 和推动型规则一起使用；Focus 管上限，防止过度扩散。

## License

MIT. See `LICENSE`.
