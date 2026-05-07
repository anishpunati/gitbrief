#!/bin/bash
set -e  # stop on any error

TOOL_DIR="$(cd "$(dirname "$0")" && pwd)"
TOOL_NAME="gitbrief"
DESCRIPTION="Instant weekly git digest — scan local repos, output beautiful Markdown or HTML"
GITHUB_USER="anishpunati"

echo "🚀 Shipping $TOOL_NAME..."
echo ""

cd "$TOOL_DIR"

# ── 1. .npmignore ────────────────────────────────────────────────────────────
echo "📋 Writing .npmignore..."
cat > .npmignore << 'NPMIGNORE'
BUILD-NOTES.md
HOSTING.md
MARKETING.md
sample-digest.html
ship.sh
.DS_Store
NPMIGNORE

# ── 2. Make binary executable ────────────────────────────────────────────────
echo "🔧 Making binary executable..."
chmod +x bin/gitbrief.js

# ── 3. Git init + first commit ───────────────────────────────────────────────
echo "📦 Initialising git..."
git init
git config user.email "anishpunati@gmail.com"
git config user.name "Anish Punati"
git add .
git commit -m "feat: initial release v1.0.0"

# ── 4. Create GitHub repo + push ─────────────────────────────────────────────
echo "🐙 Creating GitHub repo..."
gh repo create "$GITHUB_USER/$TOOL_NAME" \
  --public \
  --description "$DESCRIPTION" \
  --source=. \
  --remote=origin \
  --push

# ── 5. Tag + GitHub release ──────────────────────────────────────────────────
echo "🏷️  Tagging v1.0.0..."
git tag v1.0.0
git push --tags

echo "📣 Creating GitHub release..."
gh release create v1.0.0 \
  --title "v1.0.0 — Initial release" \
  --notes "$(head -40 README.md)"

# ── 6. npm publish ───────────────────────────────────────────────────────────
echo ""
echo "📦 Verifying npm package contents..."
npm pack --dry-run

echo ""
echo "🚢 Publishing to npm..."
npm publish --access public

# ── 7. Done ──────────────────────────────────────────────────────────────────
echo ""
echo "✅ All done!"
echo ""
echo "  GitHub:  https://github.com/$GITHUB_USER/$TOOL_NAME"
echo "  npm:     https://www.npmjs.com/package/$TOOL_NAME"
echo ""
echo "Test it: npx $TOOL_NAME --help"
