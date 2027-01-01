// Builds the site into /dist. Runs automatically on every Vercel deploy.
// Add a report: put content/<slug>.md (+ optional content/<slug>/ images) in the repo.
import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

const SITE = "https://stallionsresearch.com";
const JOIN_URL = "https://join.stallionsresearch.com";
const OUT = "dist";

const esc = (s = "") => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtDate = d => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

marked.use({ renderer: { link(href, title, text) {
  const ext = /^https?:/.test(href);
  return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ""}${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`;
} } });

// ---- static files ----
fs.rmSync(OUT, { recursive: true, force: true });
// Copy everything at the repo root that is part of the site (index.html, terms.html, logoweb.png, assets/, ...).
const SKIP = new Set(["node_modules", "dist", "content", "build.mjs", "package.json", "package-lock.json", "vercel.json", "README.md"]);
for (const f of fs.readdirSync(".")) {
  if (SKIP.has(f) || f.startsWith(".")) continue;
  fs.cpSync(f, path.join(OUT, f), { recursive: true });
}
fs.mkdirSync(path.join(OUT, "research"), { recursive: true });

// ---- read posts ----
function parse(file) {
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const slug = path.basename(file, ".md");
  for (const k of ["title", "date", "access"]) if (!meta[k]) throw new Error(`${file}: missing "${k}"`);
  if (!["free", "members"].includes(meta.access)) throw new Error(`${file}: access must be free or members`);
  return { slug, ...meta, md: m[2] };
}
const posts = fs.existsSync("content")
  ? fs.readdirSync("content").filter(f => f.endsWith(".md")).map(f => parse(path.join("content", f)))
  : [];
posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

const assetUrl = (p, file) => `/assets/research/${p.slug}/${file}`;

// ---- page shell ----
const page = ({ title, desc, url, image, inner }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${SITE}${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${SITE}${url}">
  <meta property="og:type" content="article">
  ${image ? `<meta property="og:image" content="${SITE}${image}">\n  <meta name="twitter:card" content="summary_large_image">` : ""}
  <meta name="theme-color" content="#fafafa">
  <link rel="icon" href="/logoweb.png">
  <link rel="apple-touch-icon" href="/logoweb.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/style.css">
  <link rel="stylesheet" href="/assets/research.css">
  <script src="/assets/site.js"></script>
</head>
<body>
  <site-header></site-header>
  ${inner}
  <site-footer></site-footer>
</body>
</html>
`;

const badge = p => `<span class="badge ${p.access}">${p.access === "free" ? "Free" : "Members"}</span>`;

// ---- index ----
const cards = posts.map(p => `
      <a class="card" href="/research/${p.slug}">
        <div class="thumb">
          ${p.thumbnail ? `<img src="${assetUrl(p, p.thumbnail)}" alt="" loading="lazy">` : `<span class="thumb-fallback">St.</span>`}
          ${badge(p)}
        </div>
        <div class="card-body">
          <div class="meta"><span>${fmtDate(p.date)}</span>${p.author ? `<span>${esc(p.author)}</span>` : ""}</div>
          <h2>${esc(p.title)}</h2>
          ${p.summary ? `<p>${esc(p.summary)}</p>` : ""}
        </div>
      </a>`).join("");

fs.writeFileSync(path.join(OUT, "research", "index.html"), page({
  title: "Research – Stallions Research",
  desc: "Fundamental research on onchain opportunities where value accrues.",
  url: "/research",
  image: posts[0]?.thumbnail ? assetUrl(posts[0], posts[0].thumbnail) : null,
  inner: `<section class="page-hero">
    <div class="txt">
      <h1>Research</h1>
      <p>Free reports are open to everyone. Member reports are for active members.</p>
    </div>
    <img class="art" src="/assets/art/skyline-inner.svg" alt="" width="1440" height="420">
  </section>
  <main class="research wrap">
    ${posts.length ? `<div class="grid">${cards}\n    </div>` : `<p class="empty">No reports yet.</p>`}
  </main>
  <section class="band">
    <div class="txt">
      <h2>How to join?</h2>
      <p>Gain access to our research and telegram group by acquiring our membership</p>
      <a class="btn btn-lg btn-light" href="${JOIN_URL}">Membership <span aria-hidden="true">→</span></a>
    </div>
    <img class="art" src="/assets/art/skyline-join.svg" alt="" width="1440" height="420">
  </section>`,
}));

// ---- articles ----
for (const p of posts) {
  const isFree = p.access === "free";
  const imgDir = path.join("content", p.slug);
  const dest = path.join(OUT, "assets", "research", p.slug);
  if (fs.existsSync(imgDir)) {
    fs.mkdirSync(dest, { recursive: true });
    if (isFree) fs.cpSync(imgDir, dest, { recursive: true });                       // free: all images
    else if (p.thumbnail) fs.copyFileSync(path.join(imgDir, p.thumbnail), path.join(dest, p.thumbnail)); // members: thumbnail only
  }

  let content;
  if (isFree) {
    const html = marked.parse(p.md).replace(/(<img[^>]*\ssrc=")(?!https?:|\/|data:)([^"]+)"/g, `$1/assets/research/${p.slug}/$2"`);
    content = `<div class="prose">${html}</div>`;
  } else {
    // Members-only text is deliberately NOT written to dist (gating comes later).
    content = `<div class="locked"><p>This report is for members.</p><a class="btn" href="${JOIN_URL}">Get membership</a></div>`;
  }

  fs.writeFileSync(path.join(OUT, "research", `${p.slug}.html`), page({
    title: `${p.title} – Stallions Research`,
    desc: p.summary || p.title,
    url: `/research/${p.slug}`,
    image: p.thumbnail ? assetUrl(p, p.thumbnail) : null,
    inner: `<main class="article">
    <a class="back" href="/research">&larr; Research</a>
    <h1>${esc(p.title)}</h1>
    <div class="meta">${badge(p)}<span>${fmtDate(p.date)}</span>${p.author ? `<span>${esc(p.author)}</span>` : ""}${p.conviction ? `<span>Conviction ${esc(p.conviction)}</span>` : ""}</div>
    ${content}
    <p class="disclaimer">For information only. Not investment advice. See <a href="/terms">Terms &amp; Privacy</a>.</p>
  </main>`,
  }));
}
console.log(`Built ${posts.length} report(s) into ${OUT}/`);
