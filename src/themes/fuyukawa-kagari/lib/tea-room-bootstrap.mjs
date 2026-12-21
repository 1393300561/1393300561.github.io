(() => {
  window.__daniyaTeaRoomBootstrapCleanup?.();
  const root = document.querySelector("[data-tea-room]");
  if (!root) return;

  const enter = root.querySelector("[data-tea-enter]");
  const status = root.querySelector("[data-tea-room-status]");
  let observer = null;
  let mountedCleanup = null;
  let cancelled = false;

  const start = async () => {
    if (cancelled || root.dataset.teaHydrating === "true" || root.dataset.teaRoomReady === "true") return;
    root.dataset.teaHydrating = "true";
    observer?.disconnect();
    observer = null;
    if (enter) {
      enter.disabled = true;
      enter.setAttribute("aria-busy", "true");
    }
    if (status) status.textContent = "正在布置茶室光影...";

    try {
      const runtime = await import("./tea-room.mjs");
      if (cancelled) return;
      const cleanup = await runtime.hydrateTeaRoom(root);
      if (cancelled) {
        cleanup?.();
        return;
      }
      mountedCleanup = typeof cleanup === "function" ? cleanup : null;
      root.dataset.teaHydrating = "false";
      root.dataset.teaRoomState = "ready";
    } catch (error) {
      if (cancelled) return;
      root.dataset.teaHydrating = "false";
      root.dataset.teaRoomState = "error";
      if (enter) {
        enter.disabled = false;
        enter.removeAttribute("aria-busy");
        enter.textContent = "重试打开茶室";
      }
      if (status) status.textContent = "场景暂时没有准备好，仍可继续浏览画廊。";
      console.error("[tea-room] 茶室加载失败", error);
    }
  };

  const onClick = () => start();
  enter?.addEventListener("click", onClick);

  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer?.disconnect();
      observer = null;
      start();
    }, { rootMargin: "240px 0px" });
    observer.observe(root);
  } else {
    start();
  }

  window.__daniyaTeaRoomBootstrapCleanup = () => {
    cancelled = true;
    observer?.disconnect();
    observer = null;
    enter?.removeEventListener("click", onClick);
    mountedCleanup?.();
    mountedCleanup = null;
    window.__daniyaTeaRoomBootstrapCleanup = null;
  };
})();