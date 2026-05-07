# Build Notes — 2026-05-07

## Problem chosen

**Weekly git digest / standup formatter.** Developers who work across multiple local repos have
no good zero-config tool to see "what did I actually do this week?"

The original `git-standup` (kamranahmedse, ~7k GitHub stars) was last meaningfully maintained in
2019. It outputs plain text only, has no multi-repo scanning from a parent directory, and produces
no HTML. Newer tools (dev-journal, Better Git Standup MCP) exist but require setup or are
embedded in larger systems.

**The gap:** a modern, zero-config, zero-dependency CLI with polished Markdown *and* beautiful
self-contained HTML output. The HTML angle is genuinely new — no existing tool produces a
shareable, print-ready digest page.

## What was considered and rejected

| Idea | Why rejected |
|------|-------------|
| Prompt manager Chrome extension | Extremely crowded: XXL Prompt Manager, PI Prompts, Open Prompt Manager all do this |
| ".env.example generator" CLI | Multiple npm packages exist (env-example-gen, generate-env-example, spotenv) |
| Bookmark cleanup web app | At least 5 Chrome extensions + several web apps already cover this |
| Meeting cost calculator extension | 7 extensions listed in a 2026 comparison article |
| AI code-block extractor | MD Code Extractor exists; similar feature in My AI Agent extension |
| Screenshot / image diff | diffchecker.com, diffguru.com, and 5+ others already do this |
| Local port viewer CLI | portkeeper and kill-my-port npm packages exist |
| URL → Markdown links CLI | urls-md by sindresorhus does exactly this |

The research process hit the same pattern repeatedly: every obvious "small tool" idea has multiple
existing solutions once you check. The weekly git digest category has *less* competition at the
quality level we're targeting.

## Implementation decisions

- **Node.js, zero dependencies.** Means `npx gitbrief` works immediately with no install step.
  Pure ANSI output for the terminal, inline CSS for HTML — no bundler needed.

- **Single binary file (`bin/gitbrief.js`).** Simpler to audit, easier to distribute as a curl
  install or GitHub raw URL fallback.

- **`--author` defaults to `git config user.email`.** The most common case; `--all-authors` for
  team overviews. Per-repo email lookup so it works even if repos have different git configs.

- **HTML is self-contained (no external fonts/CDNs).** Privacy-first; works offline; safe to
  attach to emails or print.

- **Repos sorted by most-recent commit date.** Most relevant work appears first.

- **Merge commits excluded by default.** They pollute standup notes; `--merges` flag restores them.

## What's left as follow-up (TODOs)

- [ ] `--format json` — machine-readable output for piping to other tools
- [ ] Config file support (`~/.gitbriefrc`) so `--repos ~/projects --since "1 week ago"` doesn't
      need to be re-typed every time
- [ ] `--copy` flag to write to clipboard directly (macOS: `pbcopy`, Linux: `xclip`)
- [ ] Watch mode (`--watch 60`) to auto-refresh in the terminal
- [ ] Interactive TUI (curses-style) for v2 Pro
- [ ] Better author matching when `git config user.email` differs across repos
      (fallback to name, prompt user if ambiguous)
- [ ] Windows support — the `git log` parsing should work but hasn't been tested on Windows
      shell paths with spaces
- [ ] GitHub Action / GitLab CI template for auto-generating weekly digests

## Verification

- Ran `node bin/gitbrief.js --help` — clean output, exits 0 ✓
- Ran against two test git repos — correct Markdown grouping by day and repo ✓
- Generated HTML — 296 lines, all key CSS classes present, title correct ✓
- Empty result (unknown author) — graceful "No commits found" message, no crash ✓
- Single-repo case (run from within a git repo) — works correctly ✓
