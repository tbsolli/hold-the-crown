"use strict";

// Check the same Pages path with a fresh URL, leaving an unchanged run intact.
$("update").onclick = async () => {
  const button = $("update");
  button.disabled = true;
  button.textContent = "Checking…";
  const url = new URL(location.href);
  url.searchParams.set("check", Date.now());
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw Error("Offline");
    const page = new DOMParser().parseFromString(
      await response.text(),
      "text/html",
    );
    const next = Number(page.documentElement.dataset.build);
    if (!Number.isSafeInteger(next) || next < 1 || !page.querySelector("#game"))
      throw Error("Invalid build");
    if (next <= Number(document.documentElement.dataset.build)) {
      $("menuStatus").textContent = "Game is up to date.";
      return;
    }
    if (
      confirm(
        "Update available. Reload and end this run? Your best wave and banners will be kept.",
      )
    ) {
      location.replace(url.href);
    }
  } catch {
    $("menuStatus").textContent = "Update check failed. Try again.";
  } finally {
    button.disabled = false;
    button.textContent = "↻ Update game";
  }
};
