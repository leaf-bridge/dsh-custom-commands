# dsh-custom-commands

[![npm version](https://img.shields.io/npm/v/dsh-custom-commands)](https://www.npmjs.com/package/dsh-custom-commands)
[![CI](https://github.com/leaf-bridge/dsh-custom-commands/actions/workflows/ci.yml/badge.svg)](https://github.com/leaf-bridge/dsh-custom-commands/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/dsh-custom-commands)](https://github.com/leaf-bridge/dsh-custom-commands/blob/main/LICENSE)

Codex / Claude-Code-style **user-defined slash commands** for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) web GUI. Each command is a Markdown file (frontmatter + prompt-template body); typing `/` in the composer opens a picker, and picking a command inserts its template body into the draft.

```text
/review        →  Review the git diff, list risks by severity, and suggest fixes.
```

Commands live only on your machine; the plugin reads nothing in the workspace except your own command files.

[English] · [简体中文](README.zh.md)

## Features

- **`/` picker** that coexists with DSH's built-in commands (`/goal`, `/plan`, …) as a separate group.
- **Layered discovery** — project `.dsh/commands` > configured `commandsDirs` > global `~/.dsh/commands`; project commands shadow global ones by name.
- **Local filtering** — the list is fetched once per session (30 s TTL) and ranked per keystroke (exact > prefix > substring > subsequence).
- **Plain-text insertion** — picking lands the readable template body, no chip.
- **Frontmatter metadata** — `description` (picker text) and `argument` (arg hint).
- **Template variables** — `$ARGUMENTS` / `$@` / `$1`…`$9` / `$$`, implemented and unit-tested as pure functions.

## Install

From the npm registry (once published):

```sh
dsh plugin --profile web add dsh-custom-commands
```

From source:

```sh
cd dsh-custom-commands
npm install
npm run build
npm pack                                    # produces dsh-custom-commands-0.1.0.tgz
dsh plugin --profile web add ./dsh-custom-commands-0.1.0.tgz
```

> Always install the **tarball** (`*.tgz`), not the directory — the directory form drags the source `node_modules` into the profile and triggers the duplicate-instance problem (see Troubleshooting).

Restart `dsh web`. Remove with `dsh plugin --profile web remove dsh-custom-commands`.

## Usage

Create `~/.dsh/commands/review.md`:

```markdown
---
description: Review recent changes
argument: files to review
---
Review the git diff ($ARGUMENTS), list risks by severity, and suggest fixes.
```

Type `/` in the composer, pick `review`, edit the inserted template, and send.

## Command file format

```markdown
---
description: one-line description shown in the picker
argument: argument hint (presence ⇒ the command accepts arguments)
---
Template body supporting $ARGUMENTS / $@ / $1…$9 / $$
```

- The frontmatter block is optional; without it the whole file is the body.
- The file basename (minus `.md`) is the command name; only regular `*.md` files are recognized.

## Config

Override fields in the profile `cordis.patch.yml`:

```yaml
- id: dsh-custom-commands
  config:
    maxCommands: 500
    commandsDirs: []
```

## Known limitation

Inline arguments are not substituted yet: the rc.7 slash pipeline restricts the trigger token to a single whitespace-free token, so `/review foo`'s `foo` is not visible to the picker, and the `{ claim }` path clears the draft instead of inserting. v1 therefore expands `$ARGUMENTS` / `$N` to empty at pick time — type arguments into the inserted body. `expandCommandBody` is fully implemented and tested for when the pipeline exposes args.

## Development

```sh
npm install
npm run check   # typecheck + test + build
```

## Troubleshooting: installed but no commands in `/`

The usual cause is a **duplicate module instance**: if the plugin's `node_modules` contains `@deepseek-ai/*` copies, `@deepseek-ai/dsh-typert-protocol` resolves to that copy instead of the host's shared one, so the `customCommands` service never registers and the picker stays empty.

DSH provides a "healed" fallback directory for out-of-tree plugins: `$DSH_HOME/profiles/node_modules` (one junction per `@deepseek-ai/*`, pointing at the dsh installation). The plugin must NOT carry its own copies — the nearest `node_modules` wins over the fallback and creates the duplicate instance.

```powershell
# 1) Does the installed plugin carry its own @deepseek-ai copies?
Test-Path "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-custom-commands\node_modules\@deepseek-ai"

# 2) If True, remove them so resolution falls through to the healed fallback
Remove-Item -Recurse -Force "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-custom-commands\node_modules\@deepseek-ai"

# 3) Restart dsh web, then hard-refresh the browser
```

> Why: `npm install` puts the `devDependencies` `@deepseek-ai/*` into the source tree's `node_modules`; a `link:` (or some `file:`) install drags that `node_modules` into the profile. The `npm pack` tarball is clean (the `files` field excludes `node_modules`), but verify with steps 1–2 after installing anyway.

## License

MIT, see [LICENSE](LICENSE).
