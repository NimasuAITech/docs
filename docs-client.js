// docs-client.js — embedded by build-docs.mjs into index.html
// This file is NOT loaded directly; it's read by the build script.

var DOCS = __DOCS__;
var SECTIONS = __SECTIONS__;

var SECTION_DESCS = {
  architecture: "Platform system design: module system, data layer, tenant routing, auth, and trade-offs.",
  learnity:     "Education vertical — K-12, higher-ed, tutoring, corporate L&D. 7 edu-* modules: people, courses, assignments, assessments, live, messaging, reports.",
  quickito:     "Manufacturing ERP — enquiry → quotation → sales order → production → dispatch. 13-phase rollout covering inventory, BoM, purchase, quality, billing, GST.",
  engineering:  "Local dev setup, CI/CD, testing strategy, VS Code, deployment runbooks."
};

var FEATURED = [
  "architecture/platform/01-overview.md",
  "architecture/platform/02-monorepo-structure.md",
  "engineering/01-local-development.md",
  "engineering/06-vscode-setup.md",
  "engineering/07-development-process.md",
  "architecture/verticals/learnity/11-roles-and-permissions.md"
];

// ── Theme ─────────────────────────────────────────────────────────
var theme = localStorage.getItem("docs-theme") || "light";
var themeBtn = document.getElementById("theme-btn");
applyTheme(theme);
themeBtn.addEventListener("click", function() {
  theme = theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  localStorage.setItem("docs-theme", theme);
  if (currentFile) renderDoc(DOCS[currentFile], currentFile);
  else buildHome();
});
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.textContent = t === "dark" ? "☀️" : "🌙";
  mermaid.initialize({ startOnLoad: false, theme: t === "dark" ? "dark" : "default", securityLevel: "loose" });
}

// ── Sidebar ──────────────────────────────────────────────────────
function colorStyle(s) {
  return "background:" + (theme === "dark" ? s.darkBg : s.colorBg) +
         ";color:"     + (theme === "dark" ? s.darkText : s.colorText);
}

function buildNav() {
  var root = document.getElementById("nav-root");
  root.innerHTML = "";
  for (var si = 0; si < SECTIONS.length; si++) {
    var s = SECTIONS[si];
    var count = s.groups.reduce(function(n, g) { return n + g.docs.length; }, 0);
    var wrap = document.createElement("div");
    wrap.className = "ns";

    var hdr = document.createElement("div");
    hdr.className = "ns-hdr";
    hdr.innerHTML =
      '<svg class="chev" viewBox="0 0 16 16" fill="currentColor"><path d="M4.427 7.427a.75.75 0 0 0 0 1.06l3.25 3.25a.75.75 0 0 0 1.06-1.06L5.56 8l3.177-3.177a.75.75 0 0 0-1.06-1.06l-3.25 3.25z" transform="rotate(270 8 8)"/></svg>' +
      s.icon + " " + s.label +
      '<span class="ns-badge" style="' + colorStyle(s) + '">' + count + "</span>";

    var items = document.createElement("div");
    items.className = "ns-items";

    for (var gi = 0; gi < s.groups.length; gi++) {
      var g = s.groups[gi];
      if (g.label) {
        var sub = document.createElement("div");
        sub.className = "nav-sub";
        sub.textContent = g.label;
        items.appendChild(sub);
      }
      for (var di = 0; di < g.docs.length; di++) {
        var doc = g.docs[di];
        var el = document.createElement("div");
        el.className = "nav-item";
        el.dataset.file = doc.file;
        el.textContent = doc.title;
        el.addEventListener("click", function() { loadDoc(this.dataset.file); });
        items.appendChild(el);
      }
    }

    hdr.addEventListener("click", function() {
      this.classList.toggle("collapsed");
      this.nextElementSibling.classList.toggle("hidden");
    });
    wrap.appendChild(hdr);
    wrap.appendChild(items);
    root.appendChild(wrap);
  }
}

// ── Home ─────────────────────────────────────────────────────────
function findDocMeta(file) {
  for (var si = 0; si < SECTIONS.length; si++) {
    var s = SECTIONS[si];
    for (var gi = 0; gi < s.groups.length; gi++) {
      var g = s.groups[gi];
      for (var di = 0; di < g.docs.length; di++) {
        if (g.docs[di].file === file) return { file: g.docs[di].file, title: g.docs[di].title, section: s };
      }
    }
  }
  return null;
}

function buildHome() {
  var scCards = "";
  for (var i = 0; i < SECTIONS.length; i++) {
    var s = SECTIONS[i];
    scCards +=
      '<div class="sc" onclick="loadDoc(' + JSON.stringify(s.groups[0].docs[0].file) + ')">' +
      '<div class="sc-icon" style="' + colorStyle(s) + '">' + s.icon + "</div>" +
      "<h3>" + s.label + "</h3>" +
      "<p>" + (SECTION_DESCS[s.id] || "") + "</p></div>";
  }
  var dcCards = "";
  for (var fi = 0; fi < FEATURED.length; fi++) {
    var d = findDocMeta(FEATURED[fi]);
    if (!d) continue;
    dcCards +=
      '<div class="dc" onclick="loadDoc(' + JSON.stringify(d.file) + ')">' +
      '<div class="dc-ico" style="' + colorStyle(d.section) + '">' + d.section.icon + "</div>" +
      "<div><strong>" + d.title + "</strong><span>" + d.section.label + "</span></div></div>";
  }
  document.getElementById("home").innerHTML =
    '<div class="hero"><h1>Learnity Platform Docs</h1>' +
    "<p>Architecture, engineering guides, UI mockups, and user manual for the NimasuVenture / Learnity SaaS platform.</p></div>" +
    '<div class="sc-grid">' + scCards + "</div>" +
    '<h2 style="font-size:1rem;font-weight:600;margin-bottom:16px;">Quick access</h2>' +
    '<div class="dc-grid">' + dcCards + "</div>";
}

// ── Load + render doc ─────────────────────────────────────────────
var currentFile = null;
var mermaidCounter = 0;

function loadDoc(file) {
  var md = DOCS[file];
  if (!md) return;
  currentFile = file;
  var navItems = document.querySelectorAll(".nav-item");
  for (var i = 0; i < navItems.length; i++) {
    navItems[i].classList.toggle("active", navItems[i].dataset.file === file);
  }
  document.getElementById("sidebar").classList.remove("open");
  renderDoc(md, file);
  history.replaceState(null, "", "#" + encodeURIComponent(file));
}

function renderDoc(mdText, file) {
  var blocks = [];
  var processed = mdText.replace(/```mermaid\n([\s\S]*?)```/g, function(_, code) {
    var id = "mm" + (mermaidCounter++);
    blocks.push({ id: id, code: code.trim() });
    return '<div class="mm-wrap" id="' + id + '"></div>';
  });

  var renderer = new marked.Renderer();
  renderer.link = function(token) {
    var href = token.href, text = token.text, title = token.title;
    if (href && href.split("#")[0].slice(-3) === ".md" && href.slice(0, 4) !== "http") {
      var base = file.split("/").slice(0, -1).join("/");
      var raw = (base ? base + "/" : "") + href.split("#")[0];
      var parts = raw.split("/");
      var clean = [];
      for (var i = 0; i < parts.length; i++) {
        if (parts[i] === "..") clean.pop();
        else if (parts[i] !== ".") clean.push(parts[i]);
      }
      var target = clean.join("/");
      return '<a href="#" onclick="loadDoc(\'' + target + '\');return false;"' +
        (title ? ' title="' + title + '"' : "") + ">" + text + "</a>";
    }
    return '<a href="' + href + '" target="_blank" rel="noopener"' +
      (title ? ' title="' + title + '"' : "") + ">" + text + "</a>";
  };

  marked.setOptions({ breaks: false, gfm: true });
  var html = marked.parse(processed, { renderer: renderer });

  var section = findSection(file);
  var titleStr = findTitle(file);
  var firstDoc = section ? section.groups[0].docs[0].file : file;
  document.getElementById("breadcrumb").innerHTML =
    '<span onclick="showHome()">Home</span>' +
    '<span class="sep">/</span>' +
    '<span onclick="loadDoc(' + JSON.stringify(firstDoc) + ')">' + (section ? section.label : "Docs") + "</span>" +
    '<span class="sep">/</span><span>' + titleStr + "</span>";

  document.getElementById("content").innerHTML = html;

  var codeBlocks = document.querySelectorAll("#content pre code");
  for (var i = 0; i < codeBlocks.length; i++) hljs.highlightElement(codeBlocks[i]);

  for (var bi = 0; bi < blocks.length; bi++) {
    var el = document.getElementById(blocks[bi].id);
    if (el) el.innerHTML = '<div class="mermaid">' + blocks[bi].code + "</div>";
  }
  if (blocks.length) mermaid.run();

  document.getElementById("home").style.display = "none";
  document.getElementById("article").style.display = "block";
  document.getElementById("main").scrollTo(0, 0);
}

function findSection(file) {
  for (var si = 0; si < SECTIONS.length; si++) {
    var s = SECTIONS[si];
    for (var gi = 0; gi < s.groups.length; gi++) {
      for (var di = 0; di < s.groups[gi].docs.length; di++) {
        if (s.groups[gi].docs[di].file === file) return s;
      }
    }
  }
  return null;
}

function findTitle(file) {
  for (var si = 0; si < SECTIONS.length; si++) {
    var s = SECTIONS[si];
    for (var gi = 0; gi < s.groups.length; gi++) {
      for (var di = 0; di < s.groups[gi].docs.length; di++) {
        if (s.groups[gi].docs[di].file === file) return s.groups[gi].docs[di].title;
      }
    }
  }
  return file.split("/").pop().replace(".md", "");
}

function showHome() {
  document.getElementById("article").style.display = "none";
  document.getElementById("home").style.display = "block";
  var navItems = document.querySelectorAll(".nav-item");
  for (var i = 0; i < navItems.length; i++) navItems[i].classList.remove("active");
  history.replaceState(null, "", window.location.pathname);
  currentFile = null;
  buildHome();
}

// ── Search ────────────────────────────────────────────────────────
var searchEl = document.getElementById("search");
var searchRes = document.getElementById("search-results");
var searchTimer;

searchEl.addEventListener("input", function() {
  clearTimeout(searchTimer);
  var q = this.value.trim();
  if (!q) { searchRes.style.display = "none"; return; }
  var captured = q;
  searchTimer = setTimeout(function() { runSearch(captured); }, 150);
});
searchEl.addEventListener("keydown", function(e) {
  if (e.key === "Escape") { searchRes.style.display = "none"; this.blur(); }
});
document.addEventListener("click", function(e) {
  if (!searchEl.contains(e.target) && !searchRes.contains(e.target))
    searchRes.style.display = "none";
});

function escapeRe(s) {
  return s.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

function runSearch(q) {
  var lower = q.toLowerCase();
  var hits = [];
  outer:
  for (var si = 0; si < SECTIONS.length; si++) {
    var s = SECTIONS[si];
    for (var gi = 0; gi < s.groups.length; gi++) {
      for (var di = 0; di < s.groups[gi].docs.length; di++) {
        var doc = s.groups[gi].docs[di];
        var content = DOCS[doc.file] || "";
        var titleMatch = doc.title.toLowerCase().indexOf(lower) !== -1;
        var bodyIdx = content.toLowerCase().indexOf(lower);
        if (!titleMatch && bodyIdx === -1) continue;
        var excerpt = "";
        if (bodyIdx !== -1) {
          var start = Math.max(0, bodyIdx - 50);
          var raw = content.slice(start, bodyIdx + 120)
            .replace(/#+\s?/g, "").replace(/\n/g, " ").trim();
          try {
            excerpt = raw.replace(new RegExp("(" + escapeRe(q) + ")", "gi"), "<mark>$1</mark>");
          } catch(e) { excerpt = raw; }
        }
        hits.push({ file: doc.file, title: doc.title, section: s.label, excerpt: excerpt });
        if (hits.length >= 10) break outer;
      }
    }
  }
  if (!hits.length) {
    searchRes.innerHTML = '<div class="sr-none">No results for "' + q + '"</div>';
  } else {
    var html = "";
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      html += '<div class="sr-item" onclick="loadDoc(' + JSON.stringify(h.file) +
        ');searchRes.style.display=\'none\';searchEl.value=\'\';">' +
        "<strong>" + h.title + "</strong>" +
        "<em>" + h.section + "</em>" +
        (h.excerpt ? "<span>" + h.excerpt + "</span>" : "") +
        "</div>";
    }
    searchRes.innerHTML = html;
  }
  searchRes.style.display = "block";
}

// ── Mobile menu ───────────────────────────────────────────────────
document.getElementById("menu-btn").addEventListener("click", function() {
  document.getElementById("sidebar").classList.toggle("open");
});

// ── Init ──────────────────────────────────────────────────────────
mermaid.initialize({ startOnLoad: false, theme: theme === "dark" ? "dark" : "default", securityLevel: "loose" });
buildNav();
buildHome();

var initHash = decodeURIComponent(window.location.hash.slice(1));
if (initHash && DOCS[initHash]) {
  loadDoc(initHash);
} else {
  showHome();
}

