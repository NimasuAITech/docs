# Nimasu Multi-Ventures — Documentation

Documentation site for the **Nimasu multi-repo platform**: a shared platform repo plus
independent vertical repos (Learnity, Quickito, …), each of which fully owns its own
`apps/web` and consumes the platform's pre-built `@nimasu/*` packages.

This repo publishes a **single self-contained `index.html`** (all markdown, CSS, and JS
inlined) to **GitHub Pages**.

## Structure

```
docs/
  architecture/platform/*.md   platform architecture + multi-repo model
  engineering/*.md             local dev, dev process, deployment, testing
  build-docs.mjs               generates index.html from the markdown above
  docs-client.js, docs-styles.css, vendor/*   inlined into index.html at build
  index.html                   generated output (served by Pages)
  .github/workflows/pages.yml  build + deploy to GitHub Pages
```

## Build locally

```bash
node build-docs.mjs
open index.html        # fully self-contained, works from file://
```

Editing docs: change the markdown under `architecture/` or `engineering/`, add/rename
entries in the `SECTIONS` array in `build-docs.mjs`, then re-run the builder.

## Deploy

Pushing to `main` triggers `.github/workflows/pages.yml`, which runs `build-docs.mjs`
and deploys the result to GitHub Pages. Enable Pages in the repo settings with source =
**GitHub Actions**.

