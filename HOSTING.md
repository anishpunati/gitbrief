# Hosting & Distribution

## Primary channel: npm

`gitbrief` is a CLI tool — npm is the natural home. Users install it with `npm install -g` or
run it instantly with `npx`.

### Step-by-step publish

1. **Create an npm account** (if you don't have one):
   ```
   npm adduser
   # follow prompts at https://www.npmjs.com/signup
   ```

2. **Log in locally:**
   ```bash
   npm login
   ```

3. **Verify the package name is free:**
   ```bash
   npm view gitbrief
   # Should return "npm error 404" — name is available
   ```

4. **Make the binary executable:**
   ```bash
   chmod +x bin/gitbrief.js
   ```

5. **Dry-run to see what gets published:**
   ```bash
   npm publish --dry-run
   ```
   Check that only `bin/gitbrief.js`, `package.json`, `README.md`, and `LICENSE` are included.
   If `node_modules/` appears, verify `.gitignore`/`.npmignore` is present.

6. **Publish:**
   ```bash
   npm publish --access public
   ```
   Your package will be live at `https://www.npmjs.com/package/gitbrief` within a minute.

7. **Test the published version:**
   ```bash
   npx gitbrief --help
   npm install -g gitbrief
   gitbrief --help
   ```

### Updating versions

```bash
# Patch fix (1.0.0 → 1.0.1)
npm version patch && npm publish

# New feature (1.0.0 → 1.1.0)
npm version minor && npm publish
```

### npm README rendering

npm displays the README.md on the package page automatically. Make sure:
- The top of the README has a clear one-liner description
- There's a usage section with copy-pasteable commands
- There's a quick demo output (already done)

---

## Fallback channel: GitHub + curl install

Create a GitHub repo (`github.com/anishpunati/gitbrief`) and add install instructions:

```bash
# Install via curl (no npm required)
curl -fsSL https://raw.githubusercontent.com/anishpunati/gitbrief/main/bin/gitbrief.js \
  -o /usr/local/bin/gitbrief && chmod +x /usr/local/bin/gitbrief
```

This lets people use it without npm, which some developers prefer.

### GitHub repo setup

```bash
git init
git add .
git commit -m "Initial release v1.0.0"
git remote add origin https://github.com/anishpunati/gitbrief.git
git push -u origin main
git tag v1.0.0
git push --tags
```

---

## Optional: Gumroad listing (for the paid Pro upgrade path)

If you build a Pro version (TUI, watch mode, etc.) in the future, set up a Gumroad product:

1. Go to https://gumroad.com → Create Product
2. Product type: Software
3. Upload a `.zip` containing the Pro version
4. Set price: $7 (one-time)
5. Link from the README: "✨ [gitbrief Pro](https://gumroad.com/...) — interactive TUI, watch mode"

---

## Required accounts

| Service | Purpose | Cost |
|---------|---------|------|
| npmjs.com | Package distribution | Free |
| GitHub | Source + issue tracking | Free |
| Gumroad (optional) | Paid Pro sales | Free + 10% fee |
