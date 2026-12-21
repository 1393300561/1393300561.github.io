import { mountArchive } from "./manga-runtime.mjs";

export function setupJournal() {
  const root = document.querySelector("[data-journal-archive]");
  if (!root) return;
  const entries = [...root.querySelectorAll("[data-entry-category]")];
  const count = root.querySelector("[data-archive-count]");
  const search = root.querySelector("[data-blog-search]");
  const tag = root.querySelector("[data-journal-tag]");
  const random = root.querySelector("[data-journal-random]");
  const empty = root.querySelector("[data-journal-empty]");
  const views = root.querySelectorAll("[data-journal-view]");
  const abort = new AbortController();
  const listen = (target, type, callback) => target.addEventListener(type, callback, { signal: abort.signal });
  const records = new Map(entries.map(entry => [entry, {
    tags: JSON.parse(entry.dataset.tags),
    text: [entry.textContent, ...JSON.parse(entry.querySelector("[data-journal-photos]")?.dataset.journalPhotos ?? "[]")
      .map(photo => photo.alt)].join(" ").toLowerCase(),
    path: entry.querySelector(".blog-post-row").pathname
  }]));
  let fullText = new Set();
  let query = search.value.trim().toLowerCase();
  const gallery = () => root.dataset.view === "gallery";
  const matches = (entry) => {
    const record = records.get(entry);
    return (!gallery() || Number(entry.dataset.photoCount) > 0)
      && (!tag.value || record.tags.includes(tag.value))
      && (!query || record.text.includes(query) || fullText.has(record.path));
  };
  const onFilter = (visible) => {
    empty.hidden = visible > 0;
    random.disabled = !visible;
    if (gallery()) {
      const total = entries.reduce((sum, entry) => sum + (entry.hidden ? 0 : Number(entry.dataset.photoCount)), 0);
      count.textContent = `${visible} 篇 · ${total} 张`;
    }
  };
  const dispose = mountArchive(root, { matches, onFilter });
  const filter = () => root.dispatchEvent(new Event("journal:filter"));
  function switchView(view) {
    root.dataset.view = view;
    views.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.journalView === view)));
    random.querySelector("span").textContent = gallery() ? "随机看图" : "随机读一篇";
    filter();
  }
  views.forEach(button => listen(button, "click", () => {
    switchView(button.dataset.journalView);
    const url = new URL(location.href);
    if (gallery()) url.searchParams.set("view", "gallery");
    else url.searchParams.delete("view");
    history.replaceState(history.state, "", url);
  }));
  listen(search, "input", () => {
    query = search.value.trim().toLowerCase();
    fullText.clear();
    filter();
  });
  listen(root, "journal:matches", event => {
    fullText = new Set(event.detail.map(href => new URL(href, location.href).pathname));
    filter();
  });
  listen(tag, "change", filter);
  listen(root, "click", event => {
    const picked = event.target.closest("[data-pick-tag]");
    if (!picked) return;
    tag.value = picked.dataset.pickTag;
    filter();
    tag.focus();
  });
  listen(empty.querySelector("button"), "click", () => {
    tag.value = "";
    search.value = "";
    search.dispatchEvent(new Event("input"));
    root.querySelector('[data-archive-category="all"]').click();
    search.focus();
  });
  listen(random, "click", () => {
    const visible = entries.filter(entry => !entry.hidden);
    if (!visible.length) return;
    if (!gallery()) {
      visible[Math.floor(Math.random() * visible.length)].querySelector(".blog-post-row").click();
      return;
    }
    const total = visible.reduce((sum, entry) => sum + Number(entry.dataset.photoCount), 0);
    let index = Math.floor(Math.random() * total);
    for (const entry of visible) {
      if (index < Number(entry.dataset.photoCount)) {
        const link = entry.querySelector("[data-photo-index]");
        link.dispatchEvent(new CustomEvent("journal:open", { bubbles: true, detail: index }));
        return;
      }
      index -= Number(entry.dataset.photoCount);
    }
  });
  switchView(new URL(location.href).searchParams.get("view") === "gallery" ? "gallery" : "notes");
  if (query) search.dispatchEvent(new Event("input"));
  document.addEventListener("astro:before-swap", () => {
    dispose();
    abort.abort();
  }, { once: true });
}
