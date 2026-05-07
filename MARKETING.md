# Marketing & Monetization

## Headline
**"Turn your git history into a beautiful weekly digest — one command, zero setup."**

---

## Pricing recommendation

**Free, open source (MIT).** No paid tier at launch.

**Rationale:** CLI utilities that are free with zero friction get 10–100× the organic reach of paid-upfront tools. The distribution flywheel — npm downloads → GitHub stars → blog posts → more downloads — only starts spinning if the bar to try it is zero.

**Comparable tools (all free):**
- `git-standup` by kamranahmedse — 7k+ GitHub stars, free
- `jrnl` — similar category, free
- Simon Willison's CLI tools (ttok, llm, etc.) — free, drives consulting business

**Future paid path (v2+):**
Once `gitbrief` has 500+ GitHub stars and organic traffic, add a Pro tier on Gumroad at **$7 one-time** for:
- Interactive TUI (arrow keys to browse commits, kill a process, etc.)
- `--watch` mode (auto-refresh every N minutes)
- Email digest (send yourself the HTML via SMTP or sendgrid)
- Jira/Linear ticket auto-linking (detect `PROJ-123` patterns in commit messages)

Comparable paid CLI: `gitify` sells similar "git notification" UX at $5–12/year. Targeting $7 one-time is a reasonable ask for power users.

**Realistic 12-month revenue ceiling:**
- Free + donations: $0–$500 (GitHub Sponsors, few buyers)
- Free + $7 Gumroad Pro (if you reach 3k+ stars): 100–300 sales = **$700–$2,100**
- Free + subscription with email digest feature: 50–200 subscribers at $3/mo = **$1,800–$7,200/year**

The ceiling is modest for a CLI alone. The real value is **portfolio visibility and consulting leads** for Anish — developers who find `gitbrief` useful are exactly the audience for freelance/contract work.

---

## Launch plan (in order)

### Day 1: Ship to npm, create GitHub repo
```bash
npm publish
# Push to github.com/anishpunati/gitbrief
```
Make sure the GitHub README looks polished — that's the first thing anyone sees.

### Day 2 (Monday or Tuesday): Show HN

Post to Hacker News as a "Show HN":

**Title:** `Show HN: gitbrief – instant weekly git digest from your local repos (npx gitbrief)`

**Top comment to post immediately after submission:**
> "I kept rewriting the same standup notes every Monday morning by scanning my git log across 5 repos. This took 15 minutes and I always missed commits.
>
> gitbrief scans every git repo in a directory, groups commits by project and day, and outputs clean Markdown. Add --format html for a self-contained page you can print to PDF.
>
> Zero dependencies, single JS file. npx gitbrief to try it immediately."

**Why Show HN works for this:** Simple, focused, developer-made tools that solve a specific workflow frustration consistently get 30–100 upvotes on HN. Past examples: tools like git-standup, hub, gh, etc. all originated from community posts.

**Best time to post:** Tuesday 8–10 AM ET.

### Day 3: Reddit posts

Post in these three subreddits (follow self-promo rules — lead with value, link to the free tool):

1. **r/git** — "I got tired of writing standups manually, so I built gitbrief"
   - Share the markdown output screenshot
   - Link to GitHub repo (free)

2. **r/webdev** — "Weekly standup hack: `npx gitbrief --repos ~/projects`"
   - Keep it conversational, mention the HTML output feature

3. **r/ExperiencedDevs** — "How do you handle weekly status updates? I automated mine"
   - Frame as a discussion; mention the tool naturally

### Day 4: Dev.to article

Write a short article (600–800 words):

**Title:** "I stopped dreading weekly standups after I built this one-command tool"

Structure:
1. Pain: 15 minutes every Monday scanning git logs
2. The tool: what it does, `npx` demo
3. How it works: 3-paragraph explanation
4. HTML output screenshot
5. "It's on npm and GitHub, MIT licensed"

Dev.to articles rank well in Google for queries like "git standup tool" and "weekly git summary."

### Week 2: Outreach

Find 5–10 developer newsletter authors or YouTubers who cover CLI tools and open source:
- Bytes.dev newsletter
- Syntax.fm (Wes Bos / Scott Tolinski) — occasionally feature small tools
- DevTools Weekly newsletter
- Awesome Node.js repository — submit a PR to add gitbrief

Short cold email template:
> Subject: gitbrief — npx tool for instant weekly git digests
>
> Hi [Name],
>
> I built gitbrief, a zero-dependency CLI that turns your local git history into a clean Markdown summary or a beautiful HTML page in one command. I thought it might be useful to share with your audience. It's MIT licensed and on npm.
>
> Would you be interested in featuring it?
>
> GitHub: [link]
> npm: [link]

---

## Where this does best

**Show HN is the single best channel.** The HN developer audience maps perfectly: they use git daily, write standups, value simplicity, and will star a clean well-made tool. A modest HN result (50+ upvotes) drives 500–2,000 npm installs in a weekend, which triggers the "recently downloaded" algorithm on npm and snowballs from there. Product Hunt is a secondary option but the CLI developer niche is less active there than on HN.

---

## What "success" looks like at 12 months

| Scenario | Metric | Revenue |
|----------|--------|---------|
| Quiet launch | 200 npm weekly downloads, 150 GitHub stars | $0 |
| Moderate | 1,000 npm weekly downloads, 800 stars | $0–$500 (sponsors) |
| Good | 5,000 weekly downloads, 3k stars, featured in a newsletter | $1,000–$3,000 (Gumroad Pro launch) |
| Great | Trending on HN, 10k stars | $3,000–$8,000 + consulting leads |

The most realistic scenario is "moderate" — enough visibility to strengthen Anish's GitHub profile and demonstrate shipping ability to potential clients or employers.
