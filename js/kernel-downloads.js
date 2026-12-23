const kernelReleaseList = document.querySelector("#kernel-release-list");
const kernelReleaseStatus = document.querySelector("#kernel-release-status");

function createKernelReleaseCard(release, index) {
  const card = document.createElement("article");
  card.classList.add("release-card", "glass");
  if (index === 0) card.classList.add("latest");

  const status = document.createElement("p");
  status.className = "release-status";
  status.textContent = index === 0 ? "Latest kernel release" : "Kernel release";

  const title = document.createElement("h2");
  title.textContent =
    typeof release.name === "string" && release.name.trim()
      ? release.name
      : release.tag_name;

  card.append(status, title);

  if (typeof release.published_at === "string") {
    const publishedAt = new Date(release.published_at);
    if (Number.isFinite(publishedAt.getTime())) {
      const date = document.createElement("p");
      date.className = "release-date";
      date.textContent = `Published ${new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
      }).format(publishedAt)}`;
      card.append(date);
    }
  }

  const assets = Array.isArray(release.assets)
    ? release.assets.filter(
        (asset) =>
          asset &&
          typeof asset.name === "string" &&
          typeof asset.browser_download_url === "string",
      )
    : [];

  if (assets.length > 0) {
    const assetList = document.createElement("ul");
    assetList.className = "release-assets";

    for (const asset of assets) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "release-link";
      link.href = asset.browser_download_url;
      link.textContent = `Download ${asset.name}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      item.append(link);
      assetList.append(item);
    }

    card.append(assetList);
  }

  const releaseLink = document.createElement("a");
  releaseLink.className = "release-link";
  releaseLink.href = `https://github.com/Zanop-Technologies/zanop-kernel/releases/tag/${encodeURIComponent(
    release.tag_name,
  )}`;
  releaseLink.textContent = "Release notes and details";
  releaseLink.target = "_blank";
  releaseLink.rel = "noopener noreferrer";
  card.append(releaseLink);

  return card;
}

async function loadKernelReleases() {
  if (!kernelReleaseList || !kernelReleaseStatus) return;

  try {
    const releases = await window.ZanopKernelAPI.fetchReleases({
      page: 1,
      perPage: 30,
    });
    const publicReleases = releases.filter(
      (release) =>
        release &&
        release.draft === false &&
        typeof release.tag_name === "string" &&
        release.tag_name.length > 0,
    );

    kernelReleaseList.replaceChildren(
      ...publicReleases.map(createKernelReleaseCard),
    );
    kernelReleaseStatus.textContent =
      publicReleases.length === 0
        ? "No public kernel releases have been published yet."
        : "";
  } catch (error) {
    console.error("Unable to load Zanop Kernel releases.", error);
    kernelReleaseStatus.textContent =
      "Unable to load kernel releases right now. Please try again later.";
  } finally {
    kernelReleaseList.setAttribute("aria-busy", "false");
  }
}

loadKernelReleases();
