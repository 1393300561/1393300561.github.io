import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createDialogScrollLock } from "../src/themes/fuyukawa-kagari/lib/dialog-scroll-lock.mjs";

function makeTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn, options = {}) {
      const list = listeners.get(type) ?? [];
      const entry = { fn, once: Boolean(options.once) };
      const signal = options.signal;
      if (signal) {
        if (signal.aborted) return;
        signal.addEventListener("abort", () => {
          const current = listeners.get(type) ?? [];
          const idx = current.indexOf(entry);
          if (idx >= 0) current.splice(idx, 1);
        }, { once: true });
      }
      list.push(entry);
      listeners.set(type, list);
    },
    dispatch(type, event = {}) {
      const evt = {
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; },
        ...event
      };
      const list = [...(listeners.get(type) ?? [])];
      for (const entry of list) {
        entry.fn(evt);
        if (entry.once) {
          const current = listeners.get(type) ?? [];
          const idx = current.indexOf(entry);
          if (idx >= 0) current.splice(idx, 1);
        }
      }
      return evt;
    },
    count(type) {
      return (listeners.get(type) ?? []).length;
    }
  };
}

function makeFixture(scrollX = 0, scrollY = 420) {
  const scrollCalls = [];
  const win = {
    ...makeTarget(),
    scrollX,
    scrollY,
    scrollTo(arg1, arg2) {
      scrollCalls.push(arg2 === undefined ? arg1 : { left: arg1, top: arg2 });
      if (typeof arg1 === "object" && arg1 !== null) {
        win.scrollX = arg1.left;
        win.scrollY = arg1.top;
      } else {
        win.scrollX = arg1;
        win.scrollY = arg2;
      }
    }
  };
  const doc = makeTarget();
  const dialog = {
    ...makeTarget(),
    open: false,
    showModalCount: 0,
    closeCount: 0,
    showModal() {
      dialog.showModalCount += 1;
      dialog.open = true;
    },
    close() {
      dialog.closeCount += 1;
      dialog.open = false;
      dialog.dispatch("close");
    }
  };
  return { win, doc, dialog, scrollCalls };
}

test("openModal blocks wheel, single-touch touchmove, and scroll keys while preserving modal controls", () => {
  const { win, doc, dialog } = makeFixture(12, 700);
  const lock = createDialogScrollLock(dialog, win, doc);

  lock.openModal();
  assert.equal(dialog.showModalCount, 1);
  assert.equal(dialog.open, true);

  assert.equal(win.dispatch("wheel", { deltaY: 400 }).defaultPrevented, true);
  assert.equal(win.dispatch("touchmove", { touches: [{}] }).defaultPrevented, true);
  assert.equal(win.dispatch("touchmove", { touches: [{}, {}] }).defaultPrevented, false);

  for (const key of ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]) {
    assert.equal(win.dispatch("keydown", { key }).defaultPrevented, true, `Expected ${key} to be blocked`);
  }
  assert.equal(win.dispatch("keydown", { key: " ", code: "Space", target: {} }).defaultPrevented, true);

  const buttonTarget = { closest: (selector) => selector.includes("button") ? {} : null };
  assert.equal(win.dispatch("keydown", { key: " ", code: "Space", target: buttonTarget }).defaultPrevented, false);

  for (const key of ["ArrowLeft", "ArrowRight", "Escape", "Tab"]) {
    assert.equal(win.dispatch("keydown", { key }).defaultPrevented, false, `Expected ${key} to pass through`);
  }
});

test("scroll drift restores locked position immediately and is idempotent on double openModal", () => {
  const { win, doc, dialog, scrollCalls } = makeFixture(0, 700);
  const lock = createDialogScrollLock(dialog, win, doc);

  lock.openModal();
  win.scrollY = 1100;
  win.dispatch("scroll");
  assert.deepEqual(scrollCalls.at(-1), { left: 0, top: 700, behavior: "instant" });
  assert.equal(win.scrollY, 700);

  win.scrollY = 950;
  lock.openModal();
  assert.equal(dialog.showModalCount, 1);
  assert.equal(win.count("wheel"), 1);
  win.dispatch("scroll");
  assert.equal(win.scrollY, 700);
});

test("close and astro:before-swap release all scroll-lock listeners", () => {
  const { win, doc, dialog } = makeFixture(0, 500);
  const lock = createDialogScrollLock(dialog, win, doc);

  lock.openModal();
  dialog.close();
  assert.equal(win.count("wheel"), 0);
  assert.equal(win.count("touchmove"), 0);
  assert.equal(win.count("keydown"), 0);
  assert.equal(win.count("scroll"), 0);
  assert.equal(win.dispatch("wheel", { deltaY: 200 }).defaultPrevented, false);

  lock.openModal();
  assert.equal(win.count("wheel"), 1);
  doc.dispatch("astro:before-swap");
  assert.equal(dialog.open, false);
  assert.equal(win.count("wheel"), 0);
  assert.equal(win.dispatch("keydown", { key: "PageDown" }).defaultPrevented, false);
});

test("lightbox components and journal styles wire scroll lock and overscroll containment", async () => {
  const [journalViewer, pictureShelf, journalCss] = await Promise.all([
    readFile(new URL("../src/themes/fuyukawa-kagari/components/JournalViewer.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/themes/fuyukawa-kagari/components/PictureShelf.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/themes/fuyukawa-kagari/styles/journal.css", import.meta.url), "utf8")
  ]);

  for (const [name, source] of [["JournalViewer.astro", journalViewer], ["PictureShelf.astro", pictureShelf]]) {
    assert.match(source, /import\s*\{\s*createDialogScrollLock\s*\}\s*from\s*"\.\.\/lib\/dialog-scroll-lock\.mjs"/, name);
    assert.match(source, /scrollLock\.openModal\(\)/, name);
  }
  assert.match(journalCss, /html:has\(\.journal-viewer\[open\]\)\s*\{[^}]*overflow:\s*hidden;[^}]*overscroll-behavior:\s*none;/);
  assert.match(journalCss, /body\[data-fuyukawa\]\s+\.journal-viewer\s*\{[^}]*overscroll-behavior:\s*contain;[^}]*touch-action:\s*none;/);
  assert.match(journalCss, /\.journal-viewer::backdrop\s*\{[^}]*overscroll-behavior:\s*contain;[^}]*touch-action:\s*none;/);
});
