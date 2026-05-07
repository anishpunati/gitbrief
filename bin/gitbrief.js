#!/usr/bin/env node
/**
 * gitbrief — weekly git digest CLI
 * Scans local repos, collects your commits, outputs Markdown or a beautiful HTML page.
 *
 * Usage:
 *   gitbrief [options]
 *
 * Options:
 *   --since <spec>     Time range passed to git (default: "7 days ago")
 *   --repos <path>     Root directory to scan for repos (default: cwd)
 *   --depth <n>        Max directory depth to search (default: 2)
 *   --author <name>    Author email/name filter (default: git config user.email)
 *   --all-authors      Include commits from all authors
 *   --format <fmt>     Output format: markdown (default) or html
 *   --output <file>    Write to file instead of stdout
 *   --no-merges        Exclude merge commits (default: true)
 *   --help             Show this help
 */

'use strict';

const { execSync } = require('child_process');
const { existsSync, readdirSync, writeFileSync } = require('fs');
const { join, basename, resolve } = require('path');
const os = require('os');

// ─── CLI arg parsing ──────────────────────────────────────────────────────────

function parseArgs(argv) {
  const args = {
    since: '7 days ago',
    repos: null,
    depth: 2,
    author: null,
    allAuthors: false,
    format: 'markdown',
    output: null,
    merges: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      console.log(`
gitbrief — instant weekly git digest

USAGE
  gitbrief [options]

OPTIONS
  --since <spec>      Time range for git log (default: "7 days ago")
                      Examples: "1 week ago", "2025-04-30", "yesterday"
  --repos <path>      Directory to scan for git repos (default: current dir)
  --depth <n>         Max subdirectory depth to scan (default: 2)
  --author <pattern>  Filter commits by author email/name (default: your git email)
  --all-authors       Include commits from all authors
  --format <fmt>      Output format: markdown (default) or html
  --output <file>     Write output to file (default: print to stdout)
  --merges            Include merge commits (excluded by default)
  --help              Show this help

EXAMPLES
  # Show last 7 days for all repos under ~/projects
  gitbrief --repos ~/projects

  # Generate a beautiful HTML digest for the past 2 weeks
  gitbrief --since "2 weeks ago" --format html --output weekly.html

  # Standup: just the last working day, markdown
  gitbrief --since "1 day ago"
`);
      process.exit(0);
    }
    if (a === '--since' && argv[i + 1]) { args.since = argv[++i]; continue; }
    if (a === '--repos' && argv[i + 1]) { args.repos = argv[++i]; continue; }
    if (a === '--depth' && argv[i + 1]) { args.depth = parseInt(argv[++i], 10); continue; }
    if (a === '--author' && argv[i + 1]) { args.author = argv[++i]; continue; }
    if (a === '--all-authors') { args.allAuthors = true; continue; }
    if (a === '--format' && argv[i + 1]) { args.format = argv[++i]; continue; }
    if (a === '--output' && argv[i + 1]) { args.output = argv[++i]; continue; }
    if (a === '--merges') { args.merges = true; continue; }
  }

  if (args.repos) {
    args.repos = args.repos.replace(/^~/, os.homedir());
    args.repos = resolve(args.repos);
  } else {
    args.repos = process.cwd();
  }

  return args;
}

// ─── Repo discovery ───────────────────────────────────────────────────────────

function findGitRepos(dir, maxDepth, currentDepth = 0) {
  const repos = [];

  // If this dir itself is a git repo, use it (don't descend further)
  if (existsSync(join(dir, '.git'))) {
    repos.push(dir);
    return repos;
  }

  if (currentDepth >= maxDepth) return repos;

  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (_) {
    return repos; // permission denied or not a dir
  }

  const SKIP = new Set(['node_modules', '.git', 'vendor', '__pycache__', '.cache', 'dist', 'build']);

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
    repos.push(...findGitRepos(join(dir, entry.name), maxDepth, currentDepth + 1));
  }

  return repos;
}

// ─── Git log parsing ──────────────────────────────────────────────────────────

function getGitAuthorEmail(repoPath) {
  try {
    return execSync('git config user.email', { cwd: repoPath, stdio: ['pipe', 'pipe', 'ignore'] })
      .toString().trim();
  } catch (_) {
    return null;
  }
}

function getRemoteUrl(repoPath) {
  try {
    return execSync('git remote get-url origin', { cwd: repoPath, stdio: ['pipe', 'pipe', 'ignore'] })
      .toString().trim();
  } catch (_) {
    return null;
  }
}

function remoteToWebUrl(remote) {
  if (!remote) return null;
  // SSH: git@github.com:user/repo.git → https://github.com/user/repo
  const sshMatch = remote.match(/git@([^:]+):(.+?)(?:\.git)?$/);
  if (sshMatch) return `https://${sshMatch[1]}/${sshMatch[2]}`;
  // HTTPS: https://github.com/user/repo.git → same without .git
  if (remote.startsWith('https://')) return remote.replace(/\.git$/, '');
  return null;
}

function getCommits(repoPath, { since, author, allAuthors, merges }) {
  try {
    const authorArg = allAuthors ? '' : `--author="${author || getGitAuthorEmail(repoPath) || ''}"`;
    const mergeArg = merges ? '' : '--no-merges';
    const SEP = '|||';

    const cmd = [
      'git', 'log',
      `--since="${since}"`,
      authorArg,
      mergeArg,
      `--format="%H${SEP}%ai${SEP}%an${SEP}%ae${SEP}%s"`,
    ].filter(Boolean).join(' ');

    const raw = execSync(cmd, { cwd: repoPath, stdio: ['pipe', 'pipe', 'ignore'] })
      .toString()
      .trim();

    if (!raw) return [];

    return raw.split('\n').filter(Boolean).map(line => {
      const parts = line.split(SEP);
      const [hash, dateStr, authorName, authorEmail, ...msgParts] = parts;
      return {
        hash: hash.slice(0, 7),
        fullHash: hash,
        date: new Date(dateStr),
        authorName,
        authorEmail,
        message: msgParts.join(SEP).trim(),
      };
    }).filter(c => !isNaN(c.date));
  } catch (_) {
    return [];
  }
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function formatDay(date) {
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatDateRange(commits) {
  if (!commits.length) return '';
  const dates = commits.map(c => c.date);
  const oldest = new Date(Math.min(...dates));
  const newest = new Date(Math.max(...dates));
  const opts = { month: 'short', day: 'numeric' };
  if (oldest.getFullYear() !== newest.getFullYear()) opts.year = 'numeric';
  if (oldest.toDateString() === newest.toDateString()) {
    return newest.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
  }
  const sameMonth = oldest.getMonth() === newest.getMonth() && oldest.getFullYear() === newest.getFullYear();
  if (sameMonth) {
    return `${oldest.toLocaleDateString('en-US', opts)} – ${newest.getDate()}, ${newest.getFullYear()}`;
  }
  return `${oldest.toLocaleDateString('en-US', opts)} – ${newest.toLocaleDateString('en-US', { ...opts, year: 'numeric' })}`;
}

function groupByDay(commits) {
  const groups = new Map();
  for (const commit of commits) {
    const key = commit.date.toDateString();
    if (!groups.has(key)) groups.set(key, { date: commit.date, commits: [] });
    groups.get(key).commits.push(commit);
  }
  return Array.from(groups.values()).sort((a, b) => b.date - a.date);
}

// ─── Markdown renderer ────────────────────────────────────────────────────────

function renderMarkdown(repos, args) {
  const allCommits = repos.flatMap(r => r.commits);
  const range = formatDateRange(allCommits);
  const totalCommits = allCommits.length;

  const lines = [];
  lines.push(`# Weekly Dev Digest`);
  if (range) lines.push(`*${range} · ${repos.length} repo${repos.length !== 1 ? 's' : ''} · ${totalCommits} commit${totalCommits !== 1 ? 's' : ''}*`);
  lines.push('');

  for (const repo of repos) {
    lines.push(`---`);
    lines.push('');
    lines.push(`## 📁 ${repo.name}  ·  ${repo.commits.length} commit${repo.commits.length !== 1 ? 's' : ''}`);
    lines.push('');

    const days = groupByDay(repo.commits);
    for (const day of days) {
      lines.push(`**${formatDay(day.date)}**`);
      for (const c of day.commits) {
        const link = repo.webUrl ? `[\`${c.hash}\`](${repo.webUrl}/commit/${c.fullHash})` : `\`${c.hash}\``;
        lines.push(`- ${link} ${c.message}`);
      }
      lines.push('');
    }
  }

  if (repos.length === 0) {
    lines.push(`> No commits found in the past ${args.since} in ${args.repos}`);
  }

  return lines.join('\n');
}

// ─── HTML renderer ────────────────────────────────────────────────────────────

const PROJECT_COLORS = [
  '#6366f1', // indigo
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#f97316', // orange
  '#84cc16', // lime
];

function renderHTML(repos, args) {
  const allCommits = repos.flatMap(r => r.commits);
  const range = formatDateRange(allCommits);
  const totalCommits = allCommits.length;
  const generatedAt = new Date().toLocaleString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });

  const repoSections = repos.map((repo, idx) => {
    const color = PROJECT_COLORS[idx % PROJECT_COLORS.length];
    const days = groupByDay(repo.commits);

    const dayHtml = days.map(day => {
      const commitHtml = day.commits.map(c => {
        const hashDisplay = repo.webUrl
          ? `<a href="${repo.webUrl}/commit/${c.fullHash}" target="_blank" class="commit-hash">${c.hash}</a>`
          : `<span class="commit-hash">${c.hash}</span>`;
        return `
          <div class="commit-row">
            ${hashDisplay}
            <span class="commit-msg">${escHtml(c.message)}</span>
          </div>`;
      }).join('');

      return `
        <div class="day-group">
          <div class="day-label">${escHtml(formatDay(day.date))}</div>
          <div class="commit-list">${commitHtml}
          </div>
        </div>`;
    }).join('');

    const repoTitleLink = repo.webUrl
      ? `<a href="${repo.webUrl}" target="_blank" class="repo-title-link">${escHtml(repo.name)}</a>`
      : escHtml(repo.name);

    return `
    <section class="repo-card" style="--repo-color: ${color}">
      <div class="repo-header">
        <span class="repo-dot"></span>
        <h2 class="repo-name">${repoTitleLink}</h2>
        <span class="repo-count">${repo.commits.length} commit${repo.commits.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="repo-body">${dayHtml}
      </div>
    </section>`;
  }).join('');

  const emptyState = repos.length === 0
    ? `<div class="empty-state">
        <p>No commits found in the past <strong>${escHtml(args.since)}</strong>.</p>
        <p>Try <code>gitbrief --all-authors</code> or adjust <code>--since</code>.</p>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Weekly Dev Digest${range ? ' · ' + range : ''}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #f8fafc;
    --surface: #ffffff;
    --border: #e2e8f0;
    --text: #0f172a;
    --text-muted: #64748b;
    --text-subtle: #94a3b8;
    --code-bg: #f1f5f9;
    --shadow: 0 1px 3px 0 rgb(0 0 0 / .1), 0 1px 2px -1px rgb(0 0 0 / .1);
    --radius: 10px;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0f172a;
      --surface: #1e293b;
      --border: #334155;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --text-subtle: #64748b;
      --code-bg: #0f172a;
    }
  }

  html { font-size: 16px; }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.6;
    padding: 2rem 1rem;
    min-height: 100vh;
  }

  .container {
    max-width: 780px;
    margin: 0 auto;
  }

  /* Header */
  .page-header {
    margin-bottom: 2.5rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--border);
  }

  .page-header h1 {
    font-size: 1.75rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin-bottom: .35rem;
  }

  .header-meta {
    display: flex;
    flex-wrap: wrap;
    gap: .75rem;
    align-items: center;
    margin-top: .5rem;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: .3rem;
    background: var(--code-bg);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: .2rem .7rem;
    font-size: .8rem;
    font-weight: 500;
    color: var(--text-muted);
  }

  .generated-at {
    font-size: .8rem;
    color: var(--text-subtle);
    margin-top: .5rem;
  }

  /* Repo cards */
  .repos {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .repo-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    box-shadow: var(--shadow);
    border-left: 3px solid var(--repo-color);
  }

  .repo-header {
    display: flex;
    align-items: center;
    gap: .6rem;
    padding: .9rem 1.2rem;
    border-bottom: 1px solid var(--border);
    background: var(--bg);
  }

  .repo-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--repo-color);
    flex-shrink: 0;
  }

  .repo-name {
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    flex: 1;
  }

  .repo-title-link {
    color: inherit;
    text-decoration: none;
  }
  .repo-title-link:hover { text-decoration: underline; }

  .repo-count {
    font-size: .78rem;
    color: var(--text-subtle);
    background: var(--code-bg);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: .15rem .55rem;
    white-space: nowrap;
  }

  .repo-body {
    padding: .75rem 1.2rem 1rem;
  }

  /* Day groups */
  .day-group {
    margin-top: .85rem;
  }

  .day-group:first-child { margin-top: .2rem; }

  .day-label {
    font-size: .78rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: .05em;
    color: var(--text-subtle);
    margin-bottom: .4rem;
  }

  .commit-list {
    display: flex;
    flex-direction: column;
    gap: .3rem;
  }

  .commit-row {
    display: flex;
    align-items: baseline;
    gap: .6rem;
    font-size: .9rem;
    padding: .2rem 0;
  }

  .commit-hash {
    font-family: ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, monospace;
    font-size: .77rem;
    color: var(--repo-color);
    background: color-mix(in srgb, var(--repo-color) 10%, transparent);
    border-radius: 4px;
    padding: .1rem .4rem;
    white-space: nowrap;
    flex-shrink: 0;
    text-decoration: none;
  }

  a.commit-hash:hover { text-decoration: underline; }

  .commit-msg {
    color: var(--text);
    line-height: 1.4;
    word-break: break-word;
  }

  /* Empty state */
  .empty-state {
    text-align: center;
    padding: 3rem 1rem;
    color: var(--text-muted);
  }

  .empty-state code {
    background: var(--code-bg);
    border-radius: 4px;
    padding: .1rem .4rem;
    font-size: .9em;
  }

  /* Print */
  @media print {
    body { background: white; padding: 1rem; }
    .repo-card { break-inside: avoid; box-shadow: none; }
  }
</style>
</head>
<body>
<div class="container">
  <header class="page-header">
    <h1>Weekly Dev Digest</h1>
    <div class="header-meta">
      ${range ? `<span class="badge">📅 ${escHtml(range)}</span>` : ''}
      <span class="badge">📁 ${repos.length} repo${repos.length !== 1 ? 's' : ''}</span>
      <span class="badge">✏️ ${totalCommits} commit${totalCommits !== 1 ? 's' : ''}</span>
    </div>
    <p class="generated-at">Generated ${generatedAt} · <code>gitbrief</code></p>
  </header>

  <main class="repos">
    ${repoSections || emptyState}
  </main>
</div>
</body>
</html>`;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

function main() {
  const args = parseArgs(process.argv.slice(2));

  // Discover repos
  const repoPaths = findGitRepos(args.repos, args.depth);

  if (repoPaths.length === 0 && args.format !== 'html') {
    process.stderr.write(`No git repositories found under ${args.repos} (depth ${args.depth}).\n`);
    process.stderr.write(`Try --repos <path> or --depth <n>.\n`);
    process.exit(1);
  }

  // Collect commits per repo
  const repos = repoPaths.map(repoPath => {
    const remote = getRemoteUrl(repoPath);
    const webUrl = remoteToWebUrl(remote);
    const commits = getCommits(repoPath, args);
    return { path: repoPath, name: basename(repoPath), remote, webUrl, commits };
  }).filter(r => r.commits.length > 0)
    .sort((a, b) => {
      const aLatest = Math.max(...a.commits.map(c => c.date));
      const bLatest = Math.max(...b.commits.map(c => c.date));
      return bLatest - aLatest;
    });

  // Render
  let output;
  if (args.format === 'html') {
    output = renderHTML(repos, args);
  } else {
    output = renderMarkdown(repos, args);
  }

  // Write or print
  if (args.output) {
    writeFileSync(resolve(args.output), output, 'utf8');
    process.stderr.write(`✓ Written to ${args.output}\n`);
  } else {
    process.stdout.write(output + '\n');
  }
}

main();
