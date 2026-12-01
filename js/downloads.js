const releasePage =
  "https://github.com/Zanop-Technologies/zanop-desktop-os/releases";
const releaseApi =
  "https://api.github.com/repos/Zanop-Technologies/zanop-desktop-os/releases";
const pageSize = 30;
const cachePrefix = "zanop-releases-v1:";
const cacheTTL = 10 * 60 * 1000;
const staleTTL = 7 * 24 * 60 * 60 * 1000;

const fallbackReleases = [
  {
    version: "v0.3 Chicago",
    description: "The third Public Developer Release of Zanop Desktop OS.",
    url: `${releasePage}/tag/v0.3-alpha`,
  },
  {
    version: "v0.2 Chicago",
    description: "The second Public Developer Release of Zanop Desktop OS.",
    url: `${releasePage}/tag/v0.2-alpha`,
  },
  {
    version: "v0.1 Chicago",
    description: "The first Public Developer Release of Zanop Desktop OS.",
    url: `${releasePage}/tag/v0.1-alpha`,
  },
];

const releaseList = document.querySelector("#release-list");
const releaseButton = document.querySelector("#download-btn");

function normalizeReleases(data) {
  if (!Array.isArray(data)) return [];

  return data
    .filter(
      (release) =>
        release &&
        release.draft === false &&
        typeof release.tag_name === "string" &&
        release.tag_name.length > 0 &&
        Number.isFinite(Date.parse(release.published_at)),
    )
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .map((release) => {
      const url = `${releasePage}/tag/${encodeURIComponent(release.tag_name)}`;
      const fallback = fallbackReleases.find((item) => item.url === url);
      return {
        version: fallback?.version || release.name || release.tag_name,
        description:
          fallback?.description ||
          (release.prerelease
            ? "Public Developer Release of Zanop Desktop OS."
            : "Public release of Zanop Desktop OS."),
        url,
        publishedAt: Date.parse(release.published_at),
      };
    });
}

function renderReleases(releases) {
  if (releaseList) {
    const cards = releases.map((release, index) => {
      const card = document.createElement("article");
      card.classList.add("release-card", "glass");
      if (index === 0) card.classList.add("latest");

      const status = document.createElement("p");
      status.className = "release-status";
      status.textContent = index === 0 ? "Latest release" : "Previous release";

      const title = document.createElement("h2");
      title.className = "release-title";
      title.textContent = release.version;

      const description = document.createElement("p");
      description.className = "release-description";
      description.textContent = release.description;

      const link = document.createElement("a");
      link.className = "release-link";
      link.href = release.url;
      link.textContent = "View release on GitHub";

      card.append(status, title, description, link);
      return card;
    });
    releaseList.replaceChildren(...cards);
  }

  if (releaseButton) releaseButton.href = releases[0]?.url || releasePage;
}

function readCache(page) {
  try {
    const entry = JSON.parse(localStorage.getItem(cachePrefix + page));
    const age = Date.now() - entry?.savedAt;
    if (
      !Number.isFinite(age) ||
      age < 0 ||
      age > staleTTL ||
      typeof entry.hasNext !== "boolean" ||
      !Array.isArray(entry.releases) ||
      entry.releases.length > pageSize ||
      !entry.releases.every(
        (release) =>
          release &&
          typeof release.version === "string" &&
          typeof release.description === "string" &&
          typeof release.url === "string" &&
          release.url.startsWith(releasePage + "/tag/") &&
          Number.isFinite(release.publishedAt),
      )
    )
      return null;
    return { ...entry, fresh: age < cacheTTL };
  } catch {
    return null;
  }
}

function writeCache(page, entry) {
  try {
    localStorage.setItem(cachePrefix + page, JSON.stringify(entry));
  } catch {
    // Storage can be disabled or full; downloads still work.
  }
}

let rateLimitedUntil = 0;
let firstPageSavedAt = 0;

function getRateLimitReset() {
  try {
    return Math.max(
      rateLimitedUntil,
      Number(localStorage.getItem(cachePrefix + "retry")) || 0,
    );
  } catch {
    return rateLimitedUntil;
  }
}

function rememberRateLimit(response) {
  if (response.status !== 429 && response.status !== 403) return;
  const retryAfter = response.headers.get("Retry-After");
  const reset = response.headers.get("X-RateLimit-Reset");
  if (
    response.status === 403 &&
    retryAfter === null &&
    response.headers.get("X-RateLimit-Remaining") !== "0"
  )
    return;
  const now = Date.now();
  const retryTime =
    retryAfter === null
      ? 0
      : /^\d+$/.test(retryAfter)
        ? now + Number(retryAfter) * 1000
        : Date.parse(retryAfter);
  const resetTime = reset === null ? 0 : Number(reset) * 1000;
  rateLimitedUntil = Math.max(now + 60 * 1000, retryTime || 0, resetTime || 0);
  try {
    localStorage.setItem(cachePrefix + "retry", String(rateLimitedUntil));
  } catch {
    // Keep the cooldown in memory if storage is unavailable.
  }
}

async function fetchReleasePage(page) {
  const cached = readCache(page);
  if (cached?.fresh && (page === 1 || cached.savedAt >= firstPageSavedAt))
    return cached;
  if (getRateLimitReset() > Date.now()) {
    if (cached) return { ...cached, stale: true };
    throw new Error("GitHub rate limit reached");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(
      releaseApi + "?per_page=" + pageSize + "&page=" + page,
      { signal: controller.signal },
    );
    if (!response.ok) {
      rememberRateLimit(response);
      throw new Error("Release request failed");
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length > pageSize) {
      throw new Error("Invalid release response");
    }
    const links = response.headers.get("Link");
    const hasNext =
      data.length > 0 &&
      (links !== null
        ? /;\s*rel="next"/.test(links)
        : data.length === pageSize);
    const entry = {
      releases: normalizeReleases(data),
      hasNext,
      savedAt: Date.now(),
    };
    writeCache(page, entry);
    return entry;
  } catch (error) {
    if (cached) return { ...cached, stale: true };
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const loadedReleases = new Map();
let nextPage = 1;
let loading = false;
let hasMore = true;
let observer = null;
let loadButton = null;
let loadStatus = null;

function updateReleaseControls(message) {
  if (!loadButton) return;
  loadButton.hidden = !hasMore;
  loadButton.style.display = hasMore ? "" : "none";
  loadButton.disabled = loading;
  loadButton.textContent = loading
    ? "Loading releases..."
    : "Load older releases";
  loadStatus.textContent = message;
}

async function loadReleases() {
  if (loading || !hasMore) return;
  loading = true;
  if (observer) observer.unobserve(loadButton);
  updateReleaseControls("Loading releases...");
  let autoLoad = false;

  try {
    const entry = await fetchReleasePage(nextPage);
    if (nextPage === 1) firstPageSavedAt = entry.savedAt;
    for (const release of entry.releases) {
      loadedReleases.set(release.url, release);
    }
    if (loadedReleases.size || !entry.hasNext) {
      const releases = [...loadedReleases.values()].sort(
        (a, b) => b.publishedAt - a.publishedAt,
      );
      renderReleases(releases);
    }
    nextPage += 1;
    hasMore = entry.hasNext;
    loading = false;
    updateReleaseControls(
      entry.stale
        ? "Showing cached releases. GitHub is temporarily unavailable."
        : loadedReleases.size === 0 && !hasMore
          ? "No releases have been published yet."
          : "",
    );
    autoLoad = hasMore && !entry.stale;
  } catch {
    loading = false;
    updateReleaseControls("Unable to load releases. Please try again later.");
    if (loadButton) loadButton.textContent = "Retry loading releases";
  } finally {
    loading = false;
    if (autoLoad && observer) observer.observe(loadButton);
  }
}

if (releaseList) {
  loadButton = document.createElement("button");
  loadButton.type = "button";
  loadButton.className = "release-link";
  loadButton.textContent = "Load older releases";
  loadButton.addEventListener("click", loadReleases);

  loadStatus = document.createElement("p");
  loadStatus.setAttribute("role", "status");
  loadStatus.className = "release-status";
  const controls = document.createElement("div");
  controls.style.marginTop = "18px";
  controls.append(loadStatus, loadButton);
  releaseList.after(controls);

  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadReleases();
      },
      { rootMargin: "200px" },
    );
  }
}

if (releaseList || releaseButton) {
  renderReleases(fallbackReleases);
  loadReleases();
}
