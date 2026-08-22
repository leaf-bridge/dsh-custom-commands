# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-08-22

### Added

- Codex / Claude-Code-style user-defined slash commands for the DeepSeek Harness web GUI.
- `/` picker in the composer, coexisting with DSH's built-in commands as a separate group.
- Layered command discovery: project `.dsh/commands` > configured `commandsDirs` > global `~/.dsh/commands` (project shadows global by name).
- Per-keystroke local filtering (exact > prefix > substring > subsequence).
- Plain-text template insertion (no chip).
- Frontmatter metadata (`description`, `argument`).
- Template variables `$ARGUMENTS` / `$@` / `$1`…`$9` / `$$`, implemented and unit-tested as pure functions.
- Config schema (`maxCommands`, `commandsDirs`) with profile `cordis.patch.yml` overrides.
- Unit tests for command parsing, query scoring, the wire contract, and discovery.
