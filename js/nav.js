// Set to true to show the announcement banner above the navbar.
// Update the text below and the countdown dates in showCountdowns().
const SHOW_ANNOUNCEMENT = false;

const ANNOUNCEMENT_HTML = `
      <aside class="announcement" aria-label="Official launch dates" aria-live="polite">
        <p class="announcement-title">We will officially launch</p>
        <div class="announcement-countdowns">
          <p>
            <strong data-countdown="southeast-asia">--</strong>
            <span data-countdown-unit="southeast-asia">days</span>
            <span class="announcement-date">in Southeast Asia · Dec 20</span>
          </p>
          <p>
            <strong data-countdown="all">--</strong>
            <span data-countdown-unit="all">days</span>
            <span class="announcement-date">for everyone · Dec 20</span>
          </p>
        </div>
      </aside>
`;

class SiteNavbar extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      ${SHOW_ANNOUNCEMENT ? ANNOUNCEMENT_HTML : ""}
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

    const showCountdowns = () => {
      const getDaysUntil = (year, month, day, timeZone) => {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone,
          year: "numeric",
          month: "numeric",
          day: "numeric",
        }).formatToParts(new Date());
        const today = Object.fromEntries(
          parts.map(({ type, value }) => [type, Number(value)]),
        );
        const currentDate = Date.UTC(today.year, today.month - 1, today.day);
        const targetDate = Date.UTC(year, month - 1, day);

        return (targetDate - currentDate) / 86_400_000;
      };

      const countdowns = [
        {
          name: "southeast-asia",
          timeZone: "Asia/Singapore",
          year: 2026,
          month: 12,
          day: 20,
        },
        {
          name: "all",
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          year: 2026,
          month: 12,
          day: 20,
        },
      ];

      let completedCount = 0;

      countdowns.forEach(({ name, timeZone, year, month, day }) => {
        const days = getDaysUntil(year, month, day, timeZone);
        const countdown = this.querySelector(
          `[data-countdown="${name}"]`,
        ).closest("p");

        if (days <= 0) {
          countdown.hidden = true;
          completedCount += 1;
        } else {
          this.querySelector(`[data-countdown="${name}"]`).textContent = days;
          this.querySelector(`[data-countdown-unit="${name}"]`).textContent =
            days === 1 ? "day" : "days";
        }
      });

      if (completedCount === countdowns.length) {
        this.querySelector(".announcement").hidden = true;
      }
    };

    if (SHOW_ANNOUNCEMENT) showCountdowns();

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
      if (window.innerWidth > 920) setMenuOpen(false);
    });
  }
}

customElements.define("site-navbar", SiteNavbar);
