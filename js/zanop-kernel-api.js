(() => {
  const releasesEndpoint =
    "https://api.github.com/repos/Zanop-Technologies/zanop-kernel/releases";

  async function fetchReleases({ page = 1, perPage = 30 } = {}) {
    if (!Number.isInteger(page) || page < 1) {
      throw new RangeError("page must be a positive integer.");
    }
    if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
      throw new RangeError("perPage must be an integer between 1 and 100.");
    }

    const url = new URL(releasesEndpoint);
    url.searchParams.set("page", page);
    url.searchParams.set("per_page", perPage);

    const response = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) {
      throw new Error(
        `Unable to fetch Zanop Kernel releases (${response.status}).`,
      );
    }

    const releases = await response.json();
    if (!Array.isArray(releases)) {
      throw new Error("GitHub returned an invalid releases response.");
    }

    return releases;
  }

  window.ZanopKernelAPI = Object.freeze({ fetchReleases });
})();
