const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
const INTERACTIVE_SELECTOR = "button, a[href], input, textarea, select, [role='button']";

function isInteractiveTarget(target) {
  return Boolean(target && typeof target.closest === "function" && target.closest(INTERACTIVE_SELECTOR));
}

export function createDialogScrollLock(dialog, win = window, doc = document) {
  let controller = null;
  let lockedX = 0;
  let lockedY = 0;

  const restoreScroll = () => {
    try {
      win.scrollTo({ left: lockedX, top: lockedY, behavior: "instant" });
    } catch {
      win.scrollTo(lockedX, lockedY);
    }
  };

  const lock = (x = win.scrollX, y = win.scrollY) => {
    if (controller) return;
    lockedX = x;
    lockedY = y;
    controller = new AbortController();
    const { signal } = controller;

    win.addEventListener("wheel", (event) => {
      if (dialog.open) event.preventDefault();
    }, { passive: false, capture: true, signal });

    win.addEventListener("touchmove", (event) => {
      if (dialog.open && (!event.touches || event.touches.length <= 1)) {
        event.preventDefault();
      }
    }, { passive: false, capture: true, signal });

    win.addEventListener("keydown", (event) => {
      if (!dialog.open) return;
      if (SCROLL_KEYS.has(event.key)) {
        event.preventDefault();
        return;
      }
      if ((event.key === " " || event.code === "Space") && !isInteractiveTarget(event.target)) {
        event.preventDefault();
      }
    }, { capture: true, signal });

    win.addEventListener("scroll", () => {
      if (dialog.open && (win.scrollY !== lockedY || win.scrollX !== lockedX)) {
        restoreScroll();
      }
    }, { passive: true, signal });

    if (win.scrollY !== lockedY || win.scrollX !== lockedX) {
      restoreScroll();
    }
  };

  const unlock = () => {
    if (!controller) return;
    controller.abort();
    controller = null;
  };

  const openModal = () => {
    if (dialog.open) return;
    const x = win.scrollX;
    const y = win.scrollY;
    dialog.showModal();
    lock(x, y);
  };

  dialog.addEventListener("close", unlock);
  dialog.addEventListener("cancel", unlock);
  doc.addEventListener("astro:before-swap", () => {
    unlock();
    if (dialog.open) dialog.close();
  }, { once: true });

  return { openModal, lock, unlock };
}
