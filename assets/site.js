/* Shared header & footer: edit here and every page updates.
   Pages use <site-header></site-header> and <site-footer></site-footer>. */

const JOIN_URL = "https://join.stallionsresearch.com";

// Header nav. Set href to a path (e.g. "/watchlist") to enable one; null = disabled.
const NAV = [
  { label: "Research",    href: "/research" },
  { label: "Performance", href: "/#performance" },
];


class SiteHeader extends HTMLElement {
  connectedCallback() {
    const path = location.pathname.replace(/\/$/, "");
    const links = NAV.map(n => {
      if (!n.href) return `<span class="nav-link" aria-disabled="true">${n.label}</span>`;
      const current = path === n.href || path.startsWith(n.href + "/");
      return `<a class="nav-link" href="${n.href}"${current ? ' aria-current="page"' : ""}>${n.label}</a>`;
    }).join("");

    this.innerHTML = `
      <header class="site-header">
        <a class="brand" href="/" aria-label="Stallions Research home">
          <span class="logo">St.</span>
        </a>
        <nav class="site-nav" aria-label="Main">
          <div class="nav-links" id="nav-links">${links}</div>
          <a class="btn" href="${JOIN_URL}">Membership</a>
          <button class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">
            <span></span><span></span><span></span>
          </button>
        </nav>
      </header>`;

    const header = this.querySelector(".site-header");
    const btn = this.querySelector(".menu-btn");
    const setOpen = open => {
      header.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    this.querySelectorAll(".nav-link").forEach(a => a.addEventListener("click", () => setOpen(false)));
    btn.addEventListener("click", () => setOpen(!header.classList.contains("open")));
    document.addEventListener("keydown", e => { if (e.key === "Escape") setOpen(false); });
    document.addEventListener("click", e => { if (!header.contains(e.target)) setOpen(false); });
    window.matchMedia("(min-width: 641px)").addEventListener("change", e => { if (e.matches) setOpen(false); });
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="site-footer">
        <span>© ${new Date().getFullYear()} Stallions Research</span>
        <a href="/terms">Terms &amp; Privacy</a>
      </footer>`;
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
