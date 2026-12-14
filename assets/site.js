/* Shared header & footer: edit here and every page updates.
   Use on a page with: <site-header></site-header> and <site-footer></site-footer> */

const JOIN_URL = "https://join.stallionsresearch.com";

// Nav links. Set href to a path (e.g. "/research") to enable one; null = disabled.
const NAV = [
  { label: "Research",  href: "/research" },
  { label: "Watchlist", href: null },
  { label: "Position",  href: null },
];

const FOOTER_LINKS = [
  { label: "Terms & Privacy", href: "/terms" },
];

class SiteHeader extends HTMLElement {
  connectedCallback() {
    const links = NAV.map(n => n.href
      ? `<a class="nav-link" href="${n.href}">${n.label}</a>`
      : `<span class="nav-link" aria-disabled="true" title="Coming soon">${n.label}</span>`
    ).join("");
    this.innerHTML = `
      <header class="site-header">
        <a class="logo" href="/" aria-label="Stallions Research home">St.</a>
        <nav class="site-nav" aria-label="Main">
          ${links}
          <a class="btn" href="${JOIN_URL}">Membership</a>
        </nav>
      </header>`;
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    const links = FOOTER_LINKS.map(l => `<a href="${l.href}">${l.label}</a>`).join("");
    this.innerHTML = `
      <footer class="site-footer">
        <span>© ${new Date().getFullYear()} Stallions Research</span>
        ${links}
      </footer>`;
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
