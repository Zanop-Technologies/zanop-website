class SiteNavbar extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <header class="main glass">
        <a href="/" id="logo">
          <img id="h-img" src="assets/logo.svg" alt="Zanop Technologies Logo">
          <h2>Zanop Technologies</h2>
        </a>

        <button
          class="nav-toggle"
          type="button"
          aria-expanded="false"
          aria-controls="site-nav"
          aria-label="Open menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav class="list" id="site-nav" aria-label="Main navigation">
          <a href="index.html">Home</a>
          <a href="about.html">About</a>
          <a href="contributing.html">Contributing</a>
          <a href="contact.html">Contact Us</a>
          <a href="socials.html">Socials</a>
          <a href="downloads.html">Downloads</a>
          <a href="team.html">The Team</a>
          <a href="https://wiki.zanop-technologies.cc.cd/" target="_blank" rel="noopener">Wiki</a>
        </nav>
      </header>
    `;

    const currentPage =
      window.location.pathname.split("/").pop() || "index.html";

    this.querySelectorAll("nav a").forEach((link) => {
      if (link.getAttribute("href") === currentPage) {
        link.setAttribute("aria-current", "page");
      }
    });

    const header = this.querySelector("header.main");
    const toggle = this.querySelector(".nav-toggle");
    const nav = this.querySelector("#site-nav");

    const setMenuOpen = (open) => {
      header.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };

    toggle.addEventListener("click", () => {
      setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 850) setMenuOpen(false);
    });
  }
}

customElements.define("site-navbar", SiteNavbar);
