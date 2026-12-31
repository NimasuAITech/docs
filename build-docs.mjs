#!/usr/bin/env node
// Run: node docs/build-docs.mjs
// Generates docs/index.html — fully self-contained, works from file://

import { readdirSync, readFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));

const SECTIONS = [
  {
    id: "architecture", label: "Architecture", icon: "🏗️",
    colorBg: "#dbeafe", colorText: "#1d4ed8", darkBg: "#1c3353", darkText: "#58a6ff",
    groups: [
      {
        label: "Platform",
        docs: [
          { file: "architecture/platform/01-overview.md",               title: "Overview" },
          { file: "architecture/platform/02-monorepo-structure.md",     title: "Multi-Repo Structure" },
          { file: "architecture/platform/03-platform-module-system.md", title: "Module System" },
          { file: "architecture/platform/04-data-architecture.md",      title: "Data Architecture" },
          { file: "architecture/platform/05-tenant-routing.md",         title: "Tenant Routing" },
          { file: "architecture/platform/06-auth-and-rbac.md",          title: "Auth & RBAC" },
          { file: "architecture/platform/07-platform-modules.md",       title: "Platform Modules" },
          { file: "architecture/platform/09-trade-offs.md",             title: "Trade-offs" },
          { file: "architecture/platform/10-adding-a-vertical.md",       title: "New Vertical (from sample)" },
          { file: "architecture/platform/11-skeleton-and-verticals.md",   title: "Vertical-Owned apps/web" },
          { file: "architecture/platform/12-build-and-packaging.md",      title: "Build & Packaging" },
          { file: "architecture/platform/13-multi-repo-workflow.md",      title: "Multi-Repo Workflow" },
        ]
      }
    ]
  },
  {
    id: "learnity", label: "Learnity (Education)", icon: "🎓",
    colorBg: "#e0e7ff", colorText: "#4338ca", darkBg: "#1e1b4b", darkText: "#a5b4fc",
    groups: [
      {
        label: null,
        docs: [
          { file: "architecture/verticals/learnity/10-overview.md",              title: "Overview" },
          { file: "architecture/verticals/learnity/11-roles-and-permissions.md", title: "Roles & Permissions" },
          { file: "architecture/verticals/learnity/12-module-manifests.md",      title: "Module Manifests" },
          { file: "architecture/verticals/learnity/13-database-schema.md",       title: "Database Schema" },
          { file: "architecture/verticals/learnity/14-live-classes.md",          title: "Live Classes" },
          { file: "architecture/verticals/learnity/15-messaging.md",             title: "Messaging" },
          { file: "architecture/verticals/learnity/16-ai-integrations.md",       title: "AI Integrations" },
          { file: "architecture/verticals/learnity/17-phased-rollout.md",        title: "Phased Rollout" },
          { file: "architecture/verticals/learnity/18-trade-offs.md",            title: "Trade-offs" },
        ]
      }
    ]
  },
  {
    id: "quickito", label: "Quickito (Manufacturing)", icon: "🏭",
    colorBg: "#fef3c7", colorText: "#b45309", darkBg: "#3a2a10", darkText: "#fbbf24",
    groups: [
      {
        label: "Technical Architecture",
        docs: [
          { file: "architecture/verticals/quickito/10-overview.md",       title: "Overview" },
          { file: "architecture/verticals/quickito/15-modules.md",        title: "Module Capabilities" },
          { file: "architecture/verticals/quickito/17-phased-rollout.md", title: "Phased Rollout" },
          { file: "architecture/verticals/quickito/25-ui-and-ai.md",      title: "UI/UX & AI" },
          { file: "architecture/verticals/quickito/20-mobile-app.md",     title: "Mobile App" },
          { file: "architecture/verticals/quickito/30-recent-changes.md", title: "Recent Changes" },
        ]
      },
      {
        label: "Business & ERP",
        docs: [
          { file: "business/quickito/01-business-lifecycle.md",   title: "Business Lifecycle" },
          { file: "business/quickito/02-warehouse-management.md", title: "Warehouse & Inventory" },
          { file: "business/quickito/03-erp-coverage.md",         title: "ERP Scope & Coverage" },
          { file: "business/quickito/04-future-scope.md",         title: "Future ERP Scope" },
        ]
      }
    ]
  },
  {
    id: "engineering", label: "Engineering", icon: "⚙️",
    colorBg: "#dcfce7", colorText: "#15803d", darkBg: "#1a3a27", darkText: "#56d364",
    groups: [
      {
        label: null,
        docs: [
          { file: "engineering/01-local-development.md",       title: "Local Development" },
          { file: "engineering/07-development-process.md",     title: "Development Process" },
          { file: "engineering/02-deployment.md",              title: "Deployment" },
          { file: "engineering/08-standalone-server-deployment.md", title: "Standalone Server" },
          { file: "engineering/03-testing-strategy.md",        title: "Testing Strategy" },
          { file: "engineering/04-e2e-testing.md",             title: "E2E Testing" },
          { file: "engineering/05-infrastructure-overview.md", title: "Infrastructure" },
          { file: "engineering/06-vscode-setup.md",            title: "VS Code Setup" },
          { file: "engineering/07-vercel-deployment.md",         title: "Vercel Deployment" },
        ]
      }
    ]
  }
];

// ── Add every remaining .md file so nothing is left out ──
function addSection(id, label, icon, files) {
  const docs = files.map(f => ({ file: f, title: (readFileSync(join(__dir, f), "utf8").match(/^#\s+(.+)$/m) || [,f.split("/").pop()])[1].replace(/[`*]/g, "") }));
  SECTIONS.push({ id, label, icon, colorBg: "#f3e8ff", colorText: "#7e22ce", darkBg: "#2e1a47", darkText: "#d8b4fe", groups: [{ label: null, docs }] });
}
const listed = new Set(SECTIONS.flatMap(s => s.groups.flatMap(g => g.docs.map(d => d.file))));
const rest = readdirSync(__dir, { recursive: true }).map(f => f.replace(/\\/g, "/")).filter(f => f.endsWith(".md") && !listed.has(f)).sort();
const mock = rest.filter(f => f.includes("/mockui/")), man = rest.filter(f => f.includes("/user-manual/"));
addSection("mockui", "Learnity Mock UI", "🖼️", mock);
addSection("manual", "Learnity User Manual", "📘", man);
addSection("index", "Indexes & README", "📑", rest.filter(f => !mock.includes(f) && !man.includes(f)));

// ── Load all markdown files ──────────────────────────────────────
const allDocs = {};
let missing = 0;
for (const s of SECTIONS) {
  for (const g of s.groups) {
    for (const d of g.docs) {
      try {
        allDocs[d.file] = readFileSync(join(__dir, d.file), "utf8");
      } catch {
        console.warn("  MISSING:", d.file);
        allDocs[d.file] = `# ${d.title}\n\n_File not found._`;
        missing++;
      }
    }
  }
}

// ── Load CSS + client JS ─────────────────────────────────────────
const css = readFileSync(join(__dir, "docs-styles.css"), "utf8");
let clientJs = readFileSync(join(__dir, "docs-client.js"), "utf8");

// ── Load vendor libs (inlined so the file works fully offline / file://) ──
// Escape any "</script" so a minified blob can't terminate its own inline tag.
const esc = (js) => js.replace(/<\/script/gi, "<\\/script");
const vendor = (f) => esc(readFileSync(join(__dir, "vendor", f), "utf8"));
const markedJs   = vendor("marked.min.js");
const hljsJs     = vendor("highlight.min.js");
const mermaidJs  = vendor("mermaid.min.js");
const hljsLight  = vendor("github.min.css");
// Scope the dark hljs theme under [data-theme="dark"] so both can coexist inline.
const hljsDark   = vendor("github-dark.min.css").replace(/(^|})\s*(\.hljs)/g, (m, brace, sel) => `${brace}[data-theme="dark"] ${sel}`);

// Inject data. Use function replacers so `$` sequences in the embedded JSON
// (e.g. "$5", "$100/month") are inserted literally and not treated as
// String.replace backreference patterns — that corruption produced invalid
// JS and a blank page.
clientJs = clientJs
  .replace("__DOCS__", () => JSON.stringify(allDocs))
  .replace("__SECTIONS__", () => JSON.stringify(SECTIONS));

// ── Assemble HTML ────────────────────────────────────────────────
const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nimasu Multi Ventures — Documentation</title>
  <script>${markedJs}<\/script>
  <script>${hljsJs}<\/script>
  <script>${mermaidJs}<\/script>
  <style>${hljsLight}</style>
  <style>${hljsDark}</style>
  <style>${css}</style>
</head>
<body>
<header>
  <button class="ibtn mbtn" id="menu-btn">☰</button>
  <div class="logo" onclick="showHome()">
    <span class="logo-icon">L</span>Learnity Docs
  </div>
  <div class="header-right">
    <input type="search" id="search" placeholder="Search docs…" autocomplete="off" />
    <div id="search-results"></div>
    <button class="ibtn" id="theme-btn" title="Toggle dark mode">🌙</button>
  </div>
</header>
<nav id="sidebar"><div id="nav-root"></div></nav>
<main id="main">
  <div id="home"></div>
  <div id="article">
    <div class="art-inner">
      <div class="breadcrumb" id="breadcrumb"></div>
      <div class="md" id="content"></div>
    </div>
  </div>
</main>
<script>${esc(clientJs)}<\/script>
</body>
</html>`;

writeFileSync(join(__dir, "index.html"), html, "utf8");
const totalDocs = SECTIONS.flatMap(s => s.groups.flatMap(g => g.docs)).length;
const sizeKB = Math.round(Buffer.byteLength(html, "utf8") / 1024);
console.log(`✓ docs/index.html — ${totalDocs} docs embedded, ${sizeKB} KB${missing ? ", " + missing + " missing" : ""}`);

