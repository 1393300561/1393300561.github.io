import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { yayaLive2dContract } from "../src/themes/fuyukawa-kagari/lib/live2d-model-loader.mjs";
import {
  computeTeaRoomRigParameters,
  mountTeaRoom,
  normalizeTeaTime,
  pointerAxes,
  teaRoomCharacterAssets,
  teaRoomMessages,
  teaRoomParameterSpecs,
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
  const character = new FakeElement({ teaRender: "layered", teaRig: "v2.2", teaExpression: "neutral" }, "tea-room-character");
  const fallback = new FakeElement({}, "", ["[data-tea-character-fallback]"]);
  const status = new FakeElement();
  status.textContent = "午后 · 11 参数视差";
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
  for (const source of [component, bootstrap, runtime, controller, css, shellCss]) {
    assert.doesNotMatch(source, /#waifu/);
  }
  const stylesheetCall = runtime.indexOf("await ensureTeaRoomStylesheet");
  const addClass = runtime.indexOf('root.classList.add("tea-room")');
  const injectMarkup = runtime.indexOf("root.innerHTML = teaRoomSceneMarkup");
  assert.ok(stylesheetCall >= 0 && addClass > stylesheetCall && injectMarkup > addClass);
});

test("V3 scene markup uses V2.2 part layers aligned with manifest hashes and keeps fallback lazy", () => {
  const manifest = JSON.parse(read("docs/live2d/yaya-live2d-layer-manifest.json"));
  const preview = manifest.v22Rigging.teaRoomPreview;
  const assetRoot = new URL("../public/themes/fuyukawa-kagari/assets/", import.meta.url);
  assert.equal(manifest.v22Rigging.version, "V2.2");
  assert.equal(manifest.v22Rigging.cubismModel, false);
  assert.equal(teaRoomCharacterAssets.rigVersion, "v2.2");
  assert.equal(teaRoomCharacterAssets.plate, `/themes/fuyukawa-kagari/assets/${preview.plate.asset}`);
  assert.equal(teaRoomCharacterAssets.layers.length, preview.layers.length);
  assert.equal(teaRoomCharacterAssets.layers.length, 11);
  assert.match(teaRoomSceneMarkup, /data-tea-rig="v2\.2"/);
  assert.match(teaRoomSceneMarkup, /class="tea-room-rig-sheet"/);
  assert.equal([...teaRoomSceneMarkup.matchAll(/data-tea-render-layer/g)].length, preview.layers.length + 1);
  const plateBytes = readFileSync(new URL(preview.plate.asset, assetRoot));
  assert.equal(plateBytes.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(plateBytes.subarray(8, 12).toString("ascii"), "WEBP");
  assert.equal(plateBytes.length, preview.plate.bytes);
  assert.equal(createHash("sha256").update(plateBytes).digest("hex").toUpperCase(), preview.plate.sha256);

  for (const [index, layer] of teaRoomCharacterAssets.layers.entries()) {
    const entry = preview.layers[index];
    const [x, y, width, height] = layer.bounds;
    assert.equal(layer.part, entry.part);
    assert.equal(layer.src, `/themes/fuyukawa-kagari/assets/${entry.asset}`);
    assert.deepEqual(entry.rect, { x, y, width, height });
    assert.deepEqual(layer.intrinsic, entry.intrinsic);
    const bytes = readFileSync(new URL(entry.asset, assetRoot));
    assert.equal(bytes.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString("ascii"), "WEBP");
    assert.equal(bytes.length, entry.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex").toUpperCase(), entry.sha256);
    const expectedStyle = `left:${(x / 1312 * 100).toFixed(4)}%;top:${(y / 1199 * 100).toFixed(4)}%;width:${(width / 1312 * 100).toFixed(4)}%;height:${(height / 1199 * 100).toFixed(4)}%`;
    assert.ok(teaRoomSceneMarkup.includes(`data-tea-part="${layer.part}"`), `missing part ${layer.part}`);
    assert.ok(teaRoomSceneMarkup.includes(expectedStyle), `placement mismatch for ${layer.part}`);
  }

  assert.match(teaRoomSceneMarkup, /class="tea-room-character-fallback" data-tea-character-fallback alt=""/);
  assert.doesNotMatch(teaRoomSceneMarkup, /data-tea-character-fallback[^>]*\ssrc=/);
  assert.equal(teaRoomCharacterAssets.neutral, "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion.webp");
  assert.equal(teaRoomCharacterAssets.laugh, "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion-laugh.webp");
  assert.equal(teaRoomCharacterAssets.profile, "/themes/fuyukawa-kagari/assets/profile.webp");
});

test("11-parameter rig specs match contract and clamp neutral, laugh, blink, day/night and reduced motion", () => {
  assert.deepEqual(teaRoomParameterSpecs.map((spec) => spec.id), yayaLive2dContract.parameters);

  const clamped = computeTeaRoomRigParameters({ pointerX: 99, pointerY: -99, expression: "neutral", blink: 5, time: "day" });
  for (const spec of teaRoomParameterSpecs) {
    assert.ok(clamped[spec.id] >= spec.min && clamped[spec.id] <= spec.max, `${spec.id} out of bounds`);
  }
  assert.equal(clamped.ParamAngleX, 30);
  assert.equal(clamped.ParamAngleY, 20);
  assert.equal(clamped.ParamAngleZ, 10);
  assert.equal(clamped.ParamEyeLOpen, 0);
  assert.equal(clamped.ParamEyeROpen, 0);
  assert.equal(clamped.ParamEyeBallX, 1);
  assert.equal(clamped.ParamEyeBallY, -1);
  assert.equal(clamped.ParamMouthOpenY, 0);
  assert.equal(clamped.ParamMouthForm, 0.25);
  assert.equal(clamped.ParamBrowLY, 0.25);
  assert.equal(clamped.ParamBrowRY, 0.25);

  const night = computeTeaRoomRigParameters({ time: "night" });
  assert.equal(night.ParamMouthForm, 0.05);

  const laugh = computeTeaRoomRigParameters({ pointerX: 0.5, pointerY: 0, expression: "laugh" });
  assert.equal(laugh.ParamEyeLOpen, 0);
  assert.equal(laugh.ParamEyeROpen, 0);
  assert.equal(laugh.ParamMouthOpenY, 1);
  assert.equal(laugh.ParamMouthForm, 1);
  assert.equal(laugh.ParamBrowLY, 0.65);
  assert.equal(laugh.ParamBrowRY, 0.65);
  assert.equal(laugh.ParamAngleZ, 9);

  const reduced = computeTeaRoomRigParameters({ pointerX: 1, pointerY: -1, blink: 1, expression: "neutral", reducedMotion: true });
  assert.equal(reduced.ParamAngleX, 0);
  assert.equal(reduced.ParamAngleY, 0);
  assert.equal(reduced.ParamAngleZ, 0);
  assert.equal(reduced.ParamEyeBallX, 0);
  assert.equal(reduced.ParamEyeBallY, 0);
  assert.equal(reduced.ParamEyeLOpen, 1);
  assert.equal(reduced.ParamEyeROpen, 1);
  assert.equal(reduced.ParamBrowLY, 0);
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

test("mountTeaRoom initializes day state and synchronizes buttons, caption, rig vars and keyboard", () => {
  const h = createHarness();
  assert.equal(h.scene.dataset.time, "day");
  assert.equal(h.dayButton.getAttribute("aria-pressed"), "true");
  assert.equal(h.nightButton.getAttribute("aria-pressed"), "false");
  assert.equal(h.caption.textContent, teaRoomMessages.day);
  assert.equal(h.character.dataset.teaExpression, "neutral");
  assert.equal(h.character.style.getPropertyValue("--p-mouth-form"), "0.25");
  assert.equal(h.status.textContent, "午后 · 11 参数视差");
  h.nightButton.dispatch("click");
  assert.equal(h.scene.dataset.time, "night");
  assert.equal(h.dayButton.getAttribute("aria-pressed"), "false");
  assert.equal(h.nightButton.getAttribute("aria-pressed"), "true");
  assert.equal(h.caption.textContent, teaRoomMessages.night);
  assert.equal(h.character.style.getPropertyValue("--p-mouth-form"), "0.05");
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

test("autonomous blink toggles eye openness without mutating expression and pauses on reduced motion", () => {
  const h = createHarness();
  assert.equal(h.character.style.getPropertyValue("--p-eye-l-open"), "1");
  h.win.advance(4200);
  assert.equal(h.character.dataset.teaExpression, "neutral");
  assert.equal(h.character.dataset.teaBlink, "closed");
  assert.equal(h.character.style.getPropertyValue("--p-eye-l-open"), "0");
  assert.equal(h.character.style.getPropertyValue("--p-eye-r-open"), "0");
  h.win.advance(150);
  assert.equal(h.character.dataset.teaBlink, "open");
  assert.equal(h.character.style.getPropertyValue("--p-eye-l-open"), "1");
  h.win.reduced.set(true);
  h.win.advance(5000);
  assert.equal(h.character.style.getPropertyValue("--p-eye-l-open"), "1");
  assert.equal(h.win.timers.size, 0);
  h.cleanup();
});

test("cup interaction laughs, steams and restores expression and caption on schedule", () => {
  const h = createHarness();
  h.cup.dispatch("click");
  assert.equal(h.character.dataset.teaExpression, "laugh");
  assert.equal(h.character.style.getPropertyValue("--p-mouth-open"), "1");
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
  assert.equal(h.character.style.getPropertyValue("--p-mouth-open"), "0");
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
  assert.equal(h.character.style.getPropertyValue("--p-angle-x"), "30");
  assert.equal(h.character.style.getPropertyValue("--p-eyeball-y"), "-1");
  h.scene.dispatch("pointerleave", {});
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  assert.equal(h.scene.style.getPropertyValue("--tea-y"), "0");
  assert.equal(h.character.style.getPropertyValue("--p-angle-x"), "0");
  h.scene.dispatch("pointermove", { pointerType: "touch", clientX: 500, clientY: 200 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  h.win.reduced.set(true);
  assert.equal(h.status.textContent, "午后 · 静态光影");
  h.scene.dispatch("pointermove", { pointerType: "mouse", clientX: 500, clientY: 250 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  h.win.reduced.set(false);
  assert.equal(h.status.textContent, "午后 · 11 参数视差");
  h.scene.dispatch("pointermove", { pointerType: "mouse", clientX: 500, clientY: 250 });
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "1");
  h.win.dispatch("blur", {});
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  h.cleanup();
});

test("touch drag follows horizontally, blank tap looks and holds, vertical swipe and cup tap stay guarded", () => {
  const h = createHarness();
  // Vertical swipe locks vertical and does not move gaze or head.
  h.scene.dispatch("pointerdown", { pointerType: "touch", pointerId: 1, isPrimary: true, clientX: 300, clientY: 150 });
  h.scene.dispatch("pointermove", { pointerType: "touch", pointerId: 1, clientX: 302, clientY: 100 });
  assert.equal(h.win.frames.size, 0);
  h.win.flushFrames();
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "");
  assert.equal(h.character.style.getPropertyValue("--p-angle-x"), "0");
  h.scene.dispatch("pointerup", { pointerType: "touch", pointerId: 1, clientX: 302, clientY: 96 });
  assert.equal(h.character.dataset.teaTouch, undefined);

  // Horizontal drag activates gaze follow, survives synthesized pointerleave, holds 220ms then soft-settles.
  h.scene.dispatch("pointerdown", { pointerType: "touch", pointerId: 2, isPrimary: true, clientX: 300, clientY: 150 });
  h.scene.dispatch("pointermove", { pointerType: "touch", pointerId: 2, clientX: 460, clientY: 154 });
  h.win.flushFrames();
  assert.equal(h.character.dataset.teaTouch, "active");
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0.8");
  assert.equal(h.character.style.getPropertyValue("--p-angle-x"), "24");
  h.scene.dispatch("pointerup", { pointerType: "touch", pointerId: 2, clientX: 460, clientY: 154 });
  h.scene.dispatch("pointerleave", { pointerType: "touch", pointerId: 2 });
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0.8");
  h.win.advance(219);
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0.8");
  h.win.advance(1);
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  assert.equal(h.character.dataset.teaTouch, "settling");
  h.win.advance(450);
  assert.equal(h.character.dataset.teaTouch, undefined);

  // Blank-area tap looks toward target, holds across 1000ms, resets at 1100ms.
  h.scene.dispatch("pointerdown", { pointerType: "touch", pointerId: 3, isPrimary: true, clientX: 120, clientY: 75 });
  h.scene.dispatch("pointerup", { pointerType: "touch", pointerId: 3, clientX: 124, clientY: 78 });
  h.scene.dispatch("pointerleave", { pointerType: "touch", pointerId: 3 });
  assert.equal(h.character.dataset.teaTouch, "active");
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "-0.88");
  assert.equal(h.character.style.getPropertyValue("--p-angle-x"), "-26.4");
  h.win.advance(1000);
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "-0.88");
  h.win.advance(100);
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  assert.equal(h.character.dataset.teaTouch, "settling");
  h.win.advance(450);
  assert.equal(h.character.dataset.teaTouch, undefined);

  // Touch tap on the cup is excluded from gaze follow.
  h.scene.dispatch("pointerdown", { pointerType: "touch", pointerId: 4, isPrimary: true, target: h.cup, clientX: 460, clientY: 200 });
  h.scene.dispatch("pointerup", { pointerType: "touch", pointerId: 4, target: h.cup, clientX: 460, clientY: 200 });
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");

  // pointercancel softly resets active touch gaze and cleanup clears listeners and timers.
  h.scene.dispatch("pointerdown", { pointerType: "touch", pointerId: 5, isPrimary: true, clientX: 150, clientY: 120 });
  h.scene.dispatch("pointermove", { pointerType: "touch", pointerId: 5, clientX: 250, clientY: 122 });
  h.win.flushFrames();
  h.scene.dispatch("pointercancel", { pointerType: "touch", pointerId: 5 });
  assert.equal(h.scene.style.getPropertyValue("--tea-x"), "0");
  assert.equal(h.character.dataset.teaTouch, "settling");
  h.cleanup();
  assert.equal(h.scene.listenerCount(), 0);
  assert.equal(h.win.timers.size, 0);
  assert.equal(h.character.dataset.teaTouch, undefined);
});

test("narrow-screen layout avoids bottom-left companion zone without touching companion styles", () => {
  const css = read("src/themes/fuyukawa-kagari/styles/tea-room.css");
  const shellCss = read("src/themes/fuyukawa-kagari/styles/tea-room-shell.css");
  const mobileBlock = css.slice(css.indexOf("@media (max-width: 760px)"));
  assert.match(mobileBlock, /--tea-companion-safe-left:/);
  assert.match(mobileBlock, /\.tea-room-caption\s*\{[^}]*top:\s*12px;[^}]*right:\s*12px;[^}]*bottom:\s*auto;[^}]*left:\s*auto;/);
  assert.match(mobileBlock, /\.tea-room-footer\s*\{[^}]*padding-left:\s*var\(--tea-companion-safe-left\);/);
  assert.match(mobileBlock, /\.tea-room-teapot\s*\{[^}]*left:\s*49%;/);
  assert.match(mobileBlock, /\.tea-room-character\s*\{[^}]*left:\s*20%;/);
  assert.match(mobileBlock, /\.tea-room-cup\s*\{[^}]*width:\s*72px;\s*height:\s*64px;/);
  assert.match(mobileBlock, /\.tea-room-controls button\s*\{\s*min-height:\s*44px;/);
  assert.match(shellCss, /@media\(max-width:760px\)\{[\s\S]*align-self:flex-end;[\s\S]*min-height:44px/);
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
