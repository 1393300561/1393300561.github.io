import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  mountTeaRoom,
  normalizeTeaTime,
  pointerAxes,
  teaRoomCharacterAssets,
  teaRoomMessages,
  teaRoomSceneMarkup
} from "../src/themes/fuyukawa-kagari/lib/tea-room-controller.mjs";

const read = (relativePath: string) => readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

class FakeClassList {
  values = new Set();
  constructor(initial = "") {
    initial.split(/\s+/).filter(Boolean).forEach((name) => this.values.add(name));
  }
  add(...names) { names.forEach((name) => this.values.add(name)); }
  remove(...names) { names.forEach((name) => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
}

class FakeStyle {
  values = new Map();
  setProperty(name, value) { this.values.set(name, String(value)); }
  getPropertyValue(name) { return this.values.get(name) ?? ""; }
}

class FakeTarget {
  listeners = [];
  addEventListener(type, listener, options) {
    const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
    this.listeners.push({ type, listener, capture });
  }
  removeEventListener(type, listener, options) {
    const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
    this.listeners = this.listeners.filter((entry) => !(entry.type === type && entry.listener === listener && entry.capture === capture));
  }
  dispatch(type, event = {}) {
    const payload = { preventDefault() { this.defaultPrevented = true; }, ...event };
    payload.target ??= this;
    payload.currentTarget = this;
    for (const entry of [...this.listeners]) {
      if (entry.type === type) entry.listener(payload);
    }
    return payload;
  }
  listenerCount(type) {
    return type ? this.listeners.filter((entry) => entry.type === type).length : this.listeners.length;
  }
}

class FakeElement extends FakeTarget {
  constructor(dataset = {}, className = "", matchSelectors = []) {
    super();
    this.dataset = { ...dataset };
    this.classList = new FakeClassList(className);
    this.style = new FakeStyle();
    this.attributes = new Map();
    this.textContent = "";
    this.disabled = false;
    this.matchSelectors = new Set(matchSelectors);
    this.rect = { left: 0, top: 0, width: 100, height: 100 };
  }
  matches(selector) { return this.matchSelectors.has(selector); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === "src") this.src = undefined;
  }
  getBoundingClientRect() { return this.rect; }
}

class FakeRoot extends FakeElement {
  constructor(elements, groups = {}) {
    super();
    this.elements = elements;
    this.groups = groups;
  }
  querySelector(selector) { return this.elements[selector] ?? null; }
  querySelectorAll(selector) { return this.groups[selector] ?? []; }
}

class FakeReducedMotion extends FakeTarget {
  constructor(matches = false) {
    super();
    this.matches = matches;
  }
  set(matches) {
    this.matches = matches;
    this.dispatch("change", { matches });
  }
}

class FakeWindow extends FakeTarget {
  now = 0;
  nextId = 1;
  timers = new Map();
  frames = new Map();
  constructor(reduced = false) {
    super();
    this.reduced = new FakeReducedMotion(reduced);
  }
  matchMedia() { return this.reduced; }
  setTimeout(callback, delay = 0) {
    const id = this.nextId++;
    this.timers.set(id, { callback, due: this.now + delay });
    return id;
  }
  clearTimeout(id) { this.timers.delete(id); }
  requestAnimationFrame(callback) {
    const id = this.nextId++;
    this.frames.set(id, callback);
    return id;
  }
  cancelAnimationFrame(id) { this.frames.delete(id); }
  flushFrames() {
    for (const [id, callback] of [...this.frames]) {
      if (!this.frames.has(id)) continue;
      this.frames.delete(id);
      callback(this.now);
    }
  }
  advance(milliseconds) {
    const target = this.now + milliseconds;
    while (true) {
      let next = null;
      for (const [id, timer] of this.timers) {
        if (timer.due <= target && (!next || timer.due < next.timer.due)) next = { id, timer };
      }
      if (!next) break;
      this.timers.delete(next.id);
      this.now = next.timer.due;
      next.timer.callback();
    }
    this.now = target;
  }
}

function createHarness({ reduced = false } = {}) {
  const dayButton = new FakeElement({ teaTime: "day" });
  const nightButton = new FakeElement({ teaTime: "night" });
  const scene = new FakeElement({ time: "day" });
  scene.rect = { left: 100, top: 50, width: 400, height: 200 };
  const caption = new FakeElement();
  const cup = new FakeElement();
  const character = new FakeElement({ teaRender: "layered", teaExpression: "neutral" }, "tea-room-character");
  const fallback = new FakeElement({}, "", ["[data-tea-character-fallback]"]);
  const status = new FakeElement();
  status.textContent = "午后 · 指针视差";
  const root = new FakeRoot({
    "[data-tea-scene]": scene,
    "[data-tea-caption]": caption,
    '[data-tea-action="cup"]': cup,
    "[data-tea-character]": character,
    "[data-tea-character-fallback]": fallback,
    "[data-tea-status]": status
  }, { "[data-tea-time]": [dayButton, nightButton] });
  const win = new FakeWindow(reduced);
  const cleanup = mountTeaRoom(root, { window: win });
  return { root, scene, caption, cup, character, fallback, status, dayButton, nightButton, win, cleanup };
}

test("tea room stays independent and loads its full stylesheet only after the static shell", () => {
  const home = read("src/themes/fuyukawa-kagari/pages/HomePage.astro");
  const component = read("src/themes/fuyukawa-kagari/components/TeaRoom.astro");
  const bootstrap = read("src/themes/fuyukawa-kagari/lib/tea-room-bootstrap.mjs");
  const runtime = read("src/themes/fuyukawa-kagari/lib/tea-room.mjs");
  const controller = read("src/themes/fuyukawa-kagari/lib/tea-room-controller.mjs");
  const css = read("src/themes/fuyukawa-kagari/styles/tea-room.css");
  const shellCss = read("src/themes/fuyukawa-kagari/styles/tea-room-shell.css");
  assert.match(home, /import TeaRoom from "\.\.\/components\/TeaRoom\.astro"/);
  assert.match(home, /<TeaRoom \/>/);
  assert.match(home, /styles\/tea-room-shell\.css/);
  assert.match(component, /data-tea-room/);
  assert.match(component, /data-tea-enter/);
  assert.match(component, /data-tea-room-status/);
  assert.match(bootstrap, /IntersectionObserver/);
  assert.match(bootstrap, /重试打开茶室/);
  assert.match(bootstrap, /mountedCleanup\?\.\(\)/);
  assert.match(runtime, /await ensureTeaRoomStylesheet/);
  assert.match(runtime, /root\.classList\.add\("tea-room"\)/);
  assert.match(css, /content-visibility:\s*auto/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(shellCss, /tea-room-shell/);
  for (const source of [component, bootstrap, runtime, controller, css]) {
    assert.doesNotMatch(source, /#waifu/);
  }
  const stylesheetCall = runtime.indexOf("await ensureTeaRoomStylesheet");
  const addClass = runtime.indexOf('root.classList.add("tea-room")');
  const injectMarkup = runtime.indexOf("root.innerHTML = teaRoomSceneMarkup");
  assert.ok(stylesheetCall >= 0 && addClass > stylesheetCall && injectMarkup > addClass);
});

test("V3 scene markup uses V2.1 layers and keeps fallback images lazy", () => {
  const renderedLayers = [...teaRoomSceneMarkup.matchAll(/data-tea-render-layer/g)];
  assert.equal(renderedLayers.length, 7);
  assert.equal((teaRoomSceneMarkup.match(/class="tea-room-expression" data-tea-render-layer data-expression="neutral"/g) ?? []).length, 3);
  assert.equal((teaRoomSceneMarkup.match(/class="tea-room-expression" data-tea-render-layer data-expression="laugh"/g) ?? []).length, 3);
  assert.match(teaRoomSceneMarkup, new RegExp(teaRoomCharacterAssets.plate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  for (const layer of teaRoomCharacterAssets.layers) {
    assert.ok(teaRoomSceneMarkup.includes(layer.src), `missing layer ${layer.part}`);
    assert.match(teaRoomSceneMarkup, new RegExp(`data-tea-part="${layer.part}"[^>]+style="left:[0-9.]+%;top:[0-9.]+%;width:[0-9.]+%;height:[0-9.]+%"`));
  }
  assert.match(teaRoomSceneMarkup, /class="tea-room-character-fallback" data-tea-character-fallback alt=""/);
  assert.doesNotMatch(teaRoomSceneMarkup, /data-tea-character-fallback[^>]*\ssrc=/);
  assert.equal(teaRoomCharacterAssets.neutral, "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion.webp");
  assert.equal(teaRoomCharacterAssets.laugh, "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion-laugh.webp");
  assert.equal(teaRoomCharacterAssets.profile, "/themes/fuyukawa-kagari/assets/profile.webp");
});

test("time normalization and pointer axes stay bounded", () => {
  assert.equal(normalizeTeaTime("night"), "night");
  assert.equal(normalizeTeaTime("day"), "day");
  assert.equal(normalizeTeaTime("unknown"), "day");
  const box = { left: 100, top: 50, width: 400, height: 200 };
  assert.deepEqual(pointerAxes(300, 150, box), { x: 0, y: 0 });
  assert.deepEqual(pointerAxes(-999, 999, box), { x: -1, y: 1 });
  assert.deepEqual(pointerAxes(999, -999, box), { x: 1, y: -1 });
  assert.deepEqual(pointerAxes(300, 150, { left: 0, top: 0, width: 0, height: 0 }), { x: 0, y: 0 });
});

test("mountTeaRoom initializes day state and synchronizes buttons, caption and keyboard", () => {
  const h = createHarness();
  assert.equal(h.scene.dataset.time, "day");
  assert.equal(h.dayButton.getAttribute("aria-pressed"), "true");
  assert.equal(h.nightButton.getAttribute("aria-pressed"), "false");
  assert.equal(h.caption.textContent, teaRoomMessages.day);
  assert.equal(h.character.dataset.teaExpression, "neutral");
  assert.equal(h.status.textContent, "午后 · 指针视差");
  h.nightButton.dispatch("click");
  assert.equal(h.scene.dataset.time, "night");
  assert.equal(h.dayButton.getAttribute("aria-pressed"), "false");
  assert.equal(h.nightButton.getAttribute("aria-pressed"), "true");
  assert.equal(h.caption.textContent, teaRoomMessages.night);
  assert.match(h.scene.getAttribute("aria-label"), /夜色/);
  const left = h.scene.dispatch("keydown", { key: "ArrowLeft" });
  assert.equal(left.defaultPrevented, true);
  assert.equal(h.scene.dataset.time, "day");
  const right = h.scene.dispatch("keydown", { key: "ArrowRight" });
  assert.equal(right.defaultPrevented, true);
  assert.equal(h.scene.dataset.time, "night");
  const unrelated = h.scene.dispatch("keydown", { key: "a" });
  assert.equal(unrelated.defaultPrevented, undefined);
  h.cleanup();
});

test("cup interaction laughs, steams and restores expression and caption on schedule", () => {
  const h = createHarness();
  h.cup.dispatch("click");
  assert.equal(h.character.dataset.teaExpression, "laugh");
  assert.equal(h.scene.classList.contains("is-laughing"), true);
  assert.equal(h.scene.classList.contains("is-steaming"), false);
  assert.equal(h.caption.textContent, teaRoomMessages.cup);
  h.win.flushFrames();
  assert.equal(h.scene.classList.contains("is-steaming"), true);
  h.win.advance(1399);
  assert.equal(h.scene.classList.contains("is-steaming"), true);
  h.win.advance(1);
  assert.equal(h.scene.classList.contains("is-steaming"), false);
  h.win.advance(400);
  assert.equal(h.character.dataset.teaExpression, "neutral");
  assert.equal(h.scene.classList.contains("is-laughing"), false);
  h.win.advance(800);
  assert.equal(h.caption.textContent, teaRoomMessages.day);
  h.cleanup();
});

test("pointer parallax clamps, ignores touch, resets and honors reduced motion changes", () => {
  const h = createHarness();
  h.scene.dispatch("pointermove", { pointerType: "mouse", clientX: 999, clientY: -999 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "1");
  assert.equal(h.scene.style.getPropertyValue("--tea-y"), "-1");
  h.scene.dispatch("pointerleave", {});
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  assert.equal(h.scene.style.getPropertyValue("--tea-y"), "0");
  h.scene.dispatch("pointermove", { pointerType: "touch", clientX: 500, clientY: 200 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  h.win.reduced.set(true);
  assert.equal(h.status.textContent, "午后 · 静态光影");
  h.scene.dispatch("pointermove", { pointerType: "mouse", clientX: 500, clientY: 250 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  h.win.reduced.set(false);
  assert.equal(h.status.textContent, "午后 · 指针视差");
  h.scene.dispatch("pointermove", { pointerType: "mouse", clientX: 500, clientY: 250 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "1");
  h.win.dispatch("blur", {});
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  h.cleanup();
});

test("layered image failure walks the old portrait, laugh, profile and hidden fallback chain", () => {
  const h = createHarness();
  const layerTarget = new FakeElement({}, "", ["[data-tea-render-layer]"]);
  h.character.dispatch("error", { target: layerTarget });
  assert.equal(h.character.dataset.teaRender, "flat");
  assert.equal(h.fallback.src, teaRoomCharacterAssets.neutral);
  h.cup.dispatch("click");
  assert.equal(h.fallback.src, teaRoomCharacterAssets.laugh);
  h.character.dispatch("error", { target: h.fallback });
  assert.equal(h.character.dataset.teaRender, "profile");
  assert.equal(h.fallback.src, teaRoomCharacterAssets.profile);
  h.dayButton.dispatch("click");
  h.scene.dispatch("keydown", { key: "ArrowRight" });
  assert.equal(h.fallback.src, teaRoomCharacterAssets.profile);
  h.character.dispatch("error", { target: h.fallback });
  assert.equal(h.character.dataset.teaRender, "hidden");
  assert.equal(h.fallback.src, undefined);
  h.character.dispatch("error", { target: layerTarget });
  assert.equal(h.character.dataset.teaRender, "hidden");
  h.cleanup();
});

test("cleanup removes listeners, cancels frames and timers, and stops later interaction", () => {
  const h = createHarness();
  h.scene.dispatch("pointermove", { pointerType: "mouse", clientX: 450, clientY: 200 });
  h.cup.dispatch("click");
  assert.ok(h.win.timers.size > 0);
  assert.ok(h.win.frames.size > 0);
  const captionBefore = h.caption.textContent;
  h.cleanup();
  assert.equal(h.win.timers.size, 0);
  assert.equal(h.win.frames.size, 0);
  assert.equal(h.character.listenerCount(), 0);
  assert.equal(h.scene.listenerCount(), 0);
  assert.equal(h.cup.listenerCount(), 0);
  assert.equal(h.dayButton.listenerCount(), 0);
  assert.equal(h.nightButton.listenerCount(), 0);
  assert.equal(h.win.listenerCount(), 0);
  assert.equal(h.win.reduced.listenerCount(), 0);
  h.dayButton.dispatch("click");
  h.scene.dispatch("keydown", { key: "ArrowRight" });
  h.cup.dispatch("click");
  assert.equal(h.scene.dataset.time, "day");
  assert.equal(h.caption.textContent, captionBefore);
  assert.equal(h.character.dataset.teaExpression, "laugh");
  h.win.advance(5000);
  assert.equal(h.caption.textContent, captionBefore);
});