export const teaRoomMessages = Object.freeze({
  day: "午后的光线刚好，茶还温着。",
  night: "夜色落在窗沿，适合把今天慢慢收好。",
  cup: "叮，给你添了一盏热茶。"
});

export const teaRoomParameterSpecs = Object.freeze([
  Object.freeze({ id: "ParamAngleX", cssVar: "--p-angle-x", min: -30, default: 0, max: 30 }),
  Object.freeze({ id: "ParamAngleY", cssVar: "--p-angle-y", min: -20, default: 0, max: 20 }),
  Object.freeze({ id: "ParamAngleZ", cssVar: "--p-angle-z", min: -30, default: 0, max: 30 }),
  Object.freeze({ id: "ParamEyeLOpen", cssVar: "--p-eye-l-open", min: 0, default: 1, max: 1 }),
  Object.freeze({ id: "ParamEyeROpen", cssVar: "--p-eye-r-open", min: 0, default: 1, max: 1 }),
  Object.freeze({ id: "ParamEyeBallX", cssVar: "--p-eyeball-x", min: -1, default: 0, max: 1 }),
  Object.freeze({ id: "ParamEyeBallY", cssVar: "--p-eyeball-y", min: -1, default: 0, max: 1 }),
  Object.freeze({ id: "ParamMouthOpenY", cssVar: "--p-mouth-open", min: 0, default: 0, max: 1 }),
  Object.freeze({ id: "ParamMouthForm", cssVar: "--p-mouth-form", min: -1, default: 0.25, max: 1 }),
  Object.freeze({ id: "ParamBrowLY", cssVar: "--p-brow-l-y", min: -1, default: 0, max: 1 }),
  Object.freeze({ id: "ParamBrowRY", cssVar: "--p-brow-r-y", min: -1, default: 0, max: 1 })
]);

const v2 = "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/";
const v22 = "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2-2/";

export const teaRoomCharacterAssets = Object.freeze({
  rigVersion: "v2.2",
  neutral: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion.webp",
  laugh: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion-laugh.webp",
  profile: "/themes/fuyukawa-kagari/assets/profile.webp",
  plate: v2 + "base.webp",
  plateIntrinsic: Object.freeze({ width: 984, height: 899 }),
  canvas: Object.freeze({ width: 1312, height: 1199 }),
  layers: Object.freeze([
    Object.freeze({ part: "cheek-blush", role: "blush", src: v22 + "cheek-blush.webp", bounds: Object.freeze([268, 472, 224, 90]), intrinsic: Object.freeze({ width: 224, height: 90 }) }),
    Object.freeze({ part: "neutral-left-eye", state: "neutral", role: "eye", src: v2 + "neutral-left-eye.webp", bounds: Object.freeze([268, 468, 95, 63]), intrinsic: Object.freeze({ width: 95, height: 63 }) }),
    Object.freeze({ part: "neutral-right-eye", state: "neutral", role: "eye", src: v2 + "neutral-right-eye.webp", bounds: Object.freeze([411, 416, 105, 58]), intrinsic: Object.freeze({ width: 105, height: 58 }) }),
    Object.freeze({ part: "highlight-left", state: "neutral", role: "highlight", src: v22 + "highlight-left.webp", bounds: Object.freeze([304, 491, 52, 28]), intrinsic: Object.freeze({ width: 52, height: 28 }) }),
    Object.freeze({ part: "highlight-right", state: "neutral", role: "highlight", src: v22 + "highlight-right.webp", bounds: Object.freeze([443, 436, 46, 28]), intrinsic: Object.freeze({ width: 46, height: 28 }) }),
    Object.freeze({ part: "laugh-left-eye", state: "laugh", role: "eye", src: v2 + "laugh-left-eye.webp", bounds: Object.freeze([274, 480, 94, 52]), intrinsic: Object.freeze({ width: 94, height: 52 }) }),
    Object.freeze({ part: "laugh-right-eye", state: "laugh", role: "eye", src: v2 + "laugh-right-eye.webp", bounds: Object.freeze([410, 422, 109, 53]), intrinsic: Object.freeze({ width: 109, height: 53 }) }),
    Object.freeze({ part: "neutral-smile", state: "neutral", role: "mouth", src: v2 + "neutral-smile.webp", bounds: Object.freeze([406, 539, 70, 39]), intrinsic: Object.freeze({ width: 70, height: 39 }) }),
    Object.freeze({ part: "laugh-mouth", state: "laugh", role: "mouth", src: v2 + "laugh-mouth.webp", bounds: Object.freeze([408, 537, 69, 49]), intrinsic: Object.freeze({ width: 69, height: 49 }) }),
    Object.freeze({ part: "brow-left", role: "brow", src: v22 + "brow-left.webp", bounds: Object.freeze([258, 443, 59, 23]), intrinsic: Object.freeze({ width: 59, height: 23 }) }),
    Object.freeze({ part: "brow-right", role: "brow", src: v22 + "brow-right.webp", bounds: Object.freeze([414, 391, 67, 17]), intrinsic: Object.freeze({ width: 67, height: 17 }) })
  ])
});

const clampRange = (value, min, max) => {
  const numeric = Number.isFinite(value) ? value : 0;
  return Number(Math.max(min, Math.min(max, numeric)).toFixed(3));
};

export function normalizeTeaTime(value) {
  return value === "night" ? "night" : "day";
}

export function computeTeaRoomRigParameters({
  pointerX = 0,
  pointerY = 0,
  expression = "neutral",
  blink = 0,
  time = "day",
  reducedMotion = false
} = {}) {
  const px = clampRange(pointerX, -1, 1);
  const py = clampRange(pointerY, -1, 1);
  const isLaugh = expression === "laugh";
  const normalizedTime = normalizeTeaTime(time);

  if (reducedMotion) {
    return {
      ParamAngleX: 0,
      ParamAngleY: 0,
      ParamAngleZ: 0,
      ParamEyeLOpen: isLaugh ? 0 : 1,
      ParamEyeROpen: isLaugh ? 0 : 1,
      ParamEyeBallX: 0,
      ParamEyeBallY: 0,
      ParamMouthOpenY: isLaugh ? 1 : 0,
      ParamMouthForm: isLaugh ? 1 : (normalizedTime === "night" ? 0.05 : 0.25),
      ParamBrowLY: isLaugh ? 0.65 : 0,
      ParamBrowRY: isLaugh ? 0.65 : 0
    };
  }

  const blinkAmount = clampRange(blink, 0, 1);
  if (isLaugh) {
    return {
      ParamAngleX: clampRange(px * 30, -30, 30),
      ParamAngleY: clampRange(-py * 20, -20, 20),
      ParamAngleZ: clampRange(px * 10 + 4, -30, 30),
      ParamEyeLOpen: 0,
      ParamEyeROpen: 0,
      ParamEyeBallX: clampRange(px, -1, 1),
      ParamEyeBallY: clampRange(py, -1, 1),
      ParamMouthOpenY: 1,
      ParamMouthForm: 1,
      ParamBrowLY: 0.65,
      ParamBrowRY: 0.65
    };
  }

  return {
    ParamAngleX: clampRange(px * 30, -30, 30),
    ParamAngleY: clampRange(-py * 20, -20, 20),
    ParamAngleZ: clampRange(px * 10, -30, 30),
    ParamEyeLOpen: clampRange(1 - blinkAmount, 0, 1),
    ParamEyeROpen: clampRange(1 - blinkAmount, 0, 1),
    ParamEyeBallX: clampRange(px, -1, 1),
    ParamEyeBallY: clampRange(py, -1, 1),
    ParamMouthOpenY: 0,
    ParamMouthForm: normalizedTime === "night" ? 0.05 : 0.25,
    ParamBrowLY: clampRange(-py * 0.25, -1, 1),
    ParamBrowRY: clampRange(-py * 0.25, -1, 1)
  };
}

export function pointerAxes(clientX, clientY, box) {
  if (!box || !Number.isFinite(box.width) || !Number.isFinite(box.height) || box.width <= 0 || box.height <= 0) {
    return { x: 0, y: 0 };
  }
  const clamp = (value) => Math.max(-1, Math.min(1, value));
  const x = clamp((((clientX - box.left) / box.width) - 0.5) * 2);
  const y = clamp((((clientY - box.top) / box.height) - 0.5) * 2);
  return {
    x: Number.isFinite(x) ? Number(x.toFixed(3)) : 0,
    y: Number.isFinite(y) ? Number(y.toFixed(3)) : 0
  };
}

const percent = (value, total) => `${(value / total * 100).toFixed(4)}%`;
const layerPlacement = (bounds, canvas = teaRoomCharacterAssets.canvas) =>
  `left:${percent(bounds[0], canvas.width)};top:${percent(bounds[1], canvas.height)};width:${percent(bounds[2], canvas.width)};height:${percent(bounds[3], canvas.height)}`;

const renderLayerImg = (layer) => {
  const attrs = [
    `class="tea-room-part"`,
    `data-tea-render-layer`,
    `data-tea-part="${layer.part}"`
  ];
  if (layer.state) attrs.push(`data-expression="${layer.state}"`);
  if (layer.role) attrs.push(`data-tea-role="${layer.role}"`);
  return `<img ${attrs.join(" ")} src="${layer.src}" style="${layerPlacement(layer.bounds)}" alt="" width="${layer.intrinsic.width}" height="${layer.intrinsic.height}" loading="lazy" decoding="async" draggable="false" />`;
};

const facialMarkup = teaRoomCharacterAssets.layers.map(renderLayerImg).join("");

export const teaRoomSceneMarkup = `
  <header class="tea-room-heading">
    <div>
      <p class="tea-room-kicker">A QUIET SECOND ACT</p>
      <h2 id="tea-room-title">沉浸式茶室</h2>
      <p>把舞台的灯光调暗一点，在窗边坐下，听一会儿茶水沸腾。</p>
    </div>
    <div class="tea-room-controls" role="group" aria-label="茶室场景控制">
      <button type="button" data-tea-time="day" aria-pressed="true">午后</button>
      <button type="button" data-tea-time="night" aria-pressed="false">夜色</button>
    </div>
  </header>
  <div class="tea-room-scene" data-tea-scene data-time="day" tabindex="0" role="group" aria-label="沉浸式茶室，当前午后。可点击茶杯或按左右方向键切换昼夜。">
    <div class="tea-room-window" data-tea-layer="far" aria-hidden="true">
      <span class="tea-room-sun"></span>
      <span class="tea-room-moon"></span>
      <span class="tea-room-stars"></span>
      <span class="tea-room-cloud tea-room-cloud-a"></span>
      <span class="tea-room-cloud tea-room-cloud-b"></span>
      <span class="tea-room-horizon"></span>
      <span class="tea-room-hill tea-room-hill-a"></span>
      <span class="tea-room-hill tea-room-hill-b"></span>
      <span class="tea-room-window-frame"></span>
      <span class="tea-room-window-sill"></span>
    </div>
    <div class="tea-room-shelf" data-tea-layer="mid" aria-hidden="true">
      <span class="tea-room-plant tea-room-plant-a"></span>
      <span class="tea-room-plant tea-room-plant-b"></span>
      <span class="tea-room-books"></span>
      <span class="tea-room-lantern"></span>
    </div>
    <span class="tea-room-night-wash" aria-hidden="true"></span>
    <div class="tea-room-character" data-tea-character data-tea-render="layered" data-tea-rig="v2.2" data-tea-expression="neutral" data-tea-blink="open">
      <span class="tea-room-character-glow" aria-hidden="true"></span>
      <span class="tea-room-portrait" role="img" aria-label="角色在茶室窗边托腮，轻敲茶杯会露出笑容">
        <span class="tea-room-portrait-sheet" aria-hidden="true">
          <span class="tea-room-rig-sheet">
            <img class="tea-room-portrait-plate" data-tea-render-layer src="${teaRoomCharacterAssets.plate}" alt="" width="${teaRoomCharacterAssets.plateIntrinsic.width}" height="${teaRoomCharacterAssets.plateIntrinsic.height}" loading="lazy" decoding="async" draggable="false" />
            ${facialMarkup}
          </span>
        </span>
        <img class="tea-room-character-fallback" data-tea-character-fallback alt="" width="${teaRoomCharacterAssets.canvas.width}" height="${teaRoomCharacterAssets.canvas.height}" loading="lazy" decoding="async" draggable="false" />
      </span>
    </div>
    <div class="tea-room-table" data-tea-layer="near" aria-hidden="true">
      <span class="tea-room-table-edge"></span>
      <span class="tea-room-teapot"></span>
      <span class="tea-room-cake"></span>
    </div>
    <span class="tea-room-motes" aria-hidden="true"><i></i><i></i><i></i></span>
    <button class="tea-room-cup" type="button" data-tea-action="cup" aria-label="轻敲茶杯，让角色露出笑容并升起热气">
      <span class="tea-room-steam" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="tea-room-cup-body" aria-hidden="true"></span>
      <span class="tea-room-cup-handle" aria-hidden="true"></span>
    </button>
    <div class="tea-room-caption" data-tea-caption role="status" aria-live="polite">${teaRoomMessages.day}</div>
  </div>
  <div class="tea-room-footer">
    <span class="tea-room-live-status"><i aria-hidden="true"></i><span data-tea-status>午后 · 11 参数视差</span></span>
    <span>茶室与看板娘保持独立，可随时返回画廊</span>
  </div>`;

const clearTimer = (win, timer) => {
  if (timer === null || timer === undefined) return null;
  win.clearTimeout(timer);
  return null;
};

const clearFrame = (win, frame) => {
  if (frame === null || frame === undefined) return null;
  win.cancelAnimationFrame?.(frame);
  return null;
};

const BLINK_INTERVAL_MS = 4200;
const BLINK_DURATION_MS = 150;
const TOUCH_LOCK_PX = 8;
const TOUCH_HORIZONTAL_RATIO = 1.15;
const TOUCH_TAP_MAX_MOVE_PX = 10;
const TOUCH_DRAG_HOLD_MS = 220;
const TOUCH_TAP_HOLD_MS = 1100;
const TOUCH_SETTLE_MS = 450;

export function mountTeaRoom(root, environment = {}) {
  if (!root) return () => {};
  const win = environment.window ?? globalThis.window;
  if (!win) return () => {};

  const scene = root.querySelector("[data-tea-scene]");
  const caption = root.querySelector("[data-tea-caption]");
  const timeButtons = [...root.querySelectorAll("[data-tea-time]")];
  const cup = root.querySelector('[data-tea-action="cup"]');
  const character = root.querySelector("[data-tea-character]");
  const fallbackImage = root.querySelector("[data-tea-character-fallback]");
  const status = root.querySelector("[data-tea-status]");
  if (!scene || !caption || !cup) return () => {};

  let currentTime = normalizeTeaTime(scene.dataset.time);
  let expression = "neutral";
  let pointerX = 0;
  let pointerY = 0;
  let blink = 0;
  let renderMode = character?.dataset.teaRender || "layered";
  let disposed = false;
  let captionTimer = null;
  let laughTimer = null;
  let steamTimer = null;
  let blinkTimer = null;
  let blinkRestoreTimer = null;
  let pointerFrame = null;
  let cupFrame = null;
  let touchSession = null;
  let touchResetTimer = null;
  let touchSettleTimer = null;
  const reducedMotion = win.matchMedia?.("(prefers-reduced-motion: reduce)");

  const applyRigParameters = () => {
    if (!character) return;
    const params = computeTeaRoomRigParameters({
      pointerX,
      pointerY,
      expression,
      blink,
      time: currentTime,
      reducedMotion: Boolean(reducedMotion?.matches)
    });
    for (const spec of teaRoomParameterSpecs) {
      character.style.setProperty(spec.cssVar, String(params[spec.id]));
    }
    character.dataset.teaBlink = blink > 0 && !reducedMotion?.matches ? "closed" : "open";
  };

  const stopBlink = () => {
    blinkTimer = clearTimer(win, blinkTimer);
    blinkRestoreTimer = clearTimer(win, blinkRestoreTimer);
    blink = 0;
    if (character) character.dataset.teaBlink = "open";
  };

  const scheduleBlink = () => {
    stopBlink();
    if (disposed || reducedMotion?.matches || expression !== "neutral") return;
    blinkTimer = win.setTimeout(() => {
      blinkTimer = null;
      if (disposed || reducedMotion?.matches || expression !== "neutral") return;
      blink = 1;
      applyRigParameters();
      blinkRestoreTimer = win.setTimeout(() => {
        blinkRestoreTimer = null;
        if (disposed) return;
        blink = 0;
        applyRigParameters();
        scheduleBlink();
      }, BLINK_DURATION_MS);
    }, BLINK_INTERVAL_MS);
  };

  const applyExpression = (next = "neutral") => {
    expression = next === "laugh" ? "laugh" : "neutral";
    if (character) character.dataset.teaExpression = expression;
    if (renderMode === "flat" && fallbackImage) {
      fallbackImage.src = expression === "laugh" ? teaRoomCharacterAssets.laugh : teaRoomCharacterAssets.neutral;
    }
    if (expression === "laugh") {
      stopBlink();
    } else {
      scheduleBlink();
    }
    applyRigParameters();
  };

  const showFlatFallback = () => {
    if (!character || renderMode !== "layered") return;
    renderMode = "flat";
    character.dataset.teaRender = "flat";
    scene.classList.remove("is-laughing");
    stopBlink();
    if (fallbackImage) {
      fallbackImage.src = expression === "laugh" ? teaRoomCharacterAssets.laugh : teaRoomCharacterAssets.neutral;
    }
  };

  const showProfileFallback = () => {
    if (!character || renderMode === "profile" || renderMode === "hidden") return;
    renderMode = "profile";
    character.dataset.teaRender = "profile";
    scene.classList.remove("is-laughing");
    stopBlink();
    if (fallbackImage) fallbackImage.src = teaRoomCharacterAssets.profile;
  };

  const showHiddenFallback = () => {
    if (!character) return;
    renderMode = "hidden";
    character.dataset.teaRender = "hidden";
    scene.classList.remove("is-laughing");
    stopBlink();
    if (fallbackImage) fallbackImage.removeAttribute?.("src");
  };

  const onCharacterError = (event) => {
    if (!character || !event?.target) return;
    if (event.target.matches?.("[data-tea-character-fallback]")) {
      if (renderMode === "flat") showProfileFallback();
      else if (renderMode === "profile") showHiddenFallback();
      return;
    }
    if (event.target.matches?.("[data-tea-render-layer]")) showFlatFallback();
  };

  const updateStatus = () => {
    if (!status) return;
    const mode = reducedMotion?.matches ? "静态光影" : "11 参数视差";
    status.textContent = `${currentTime === "night" ? "夜色" : "午后"} · ${mode}`;
  };

  const setTime = (value) => {
    currentTime = normalizeTeaTime(value);
    scene.dataset.time = currentTime;
    timeButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.teaTime === currentTime));
    });
    captionTimer = clearTimer(win, captionTimer);
    laughTimer = clearTimer(win, laughTimer);
    steamTimer = clearTimer(win, steamTimer);
    cupFrame = clearFrame(win, cupFrame);
    stopBlink();
    applyExpression("neutral");
    scene.classList.remove("is-steaming", "is-laughing");
    caption.textContent = teaRoomMessages[currentTime];
    scene.setAttribute("aria-label", `沉浸式茶室，当前${currentTime === "night" ? "夜色" : "午后"}。可点击茶杯或按左右方向键切换昼夜。`);
    updateStatus();
  };

  const showCaption = (message) => {
    caption.textContent = message;
    captionTimer = clearTimer(win, captionTimer);
    captionTimer = win.setTimeout(() => {
      captionTimer = null;
      caption.textContent = teaRoomMessages[currentTime];
    }, 2600);
  };

  const clearTouchTimers = () => {
    touchResetTimer = clearTimer(win, touchResetTimer);
    touchSettleTimer = clearTimer(win, touchSettleTimer);
  };

  const setTouchState = (mode) => {
    if (!character) return;
    if (mode) character.dataset.teaTouch = mode;
    else delete character.dataset.teaTouch;
  };

  const isInteractiveTarget = (target) => {
    if (!target) return false;
    if (target === cup || cup.contains?.(target)) return true;
    if (target.matches?.("button, a, [data-tea-action]")) return true;
    return Boolean(target.closest?.("button, a, [data-tea-action]"));
  };

  const applyPointerAt = (clientX, clientY) => {
    const axes = pointerAxes(clientX, clientY, scene.getBoundingClientRect());
    pointerX = axes.x;
    pointerY = axes.y;
    scene.style.setProperty("--tea-x", String(axes.x));
    scene.style.setProperty("--tea-y", String(axes.y));
    applyRigParameters();
  };

  const resetPointer = (options = {}) => {
    pointerFrame = clearFrame(win, pointerFrame);
    touchSession = null;
    clearTouchTimers();
    pointerX = 0;
    pointerY = 0;
    scene.style.setProperty("--tea-x", "0");
    scene.style.setProperty("--tea-y", "0");
    if (options?.soft === true && !reducedMotion?.matches && !disposed) {
      setTouchState("settling");
      touchSettleTimer = win.setTimeout(() => {
        touchSettleTimer = null;
        if (!disposed && !touchSession) setTouchState(null);
      }, TOUCH_SETTLE_MS);
    } else {
      setTouchState(null);
    }
    applyRigParameters();
  };

  const scheduleTouchReset = (delayMs) => {
    clearTouchTimers();
    if (disposed || reducedMotion?.matches) {
      resetPointer();
      return;
    }
    touchResetTimer = win.setTimeout(() => {
      touchResetTimer = null;
      if (disposed) return;
      resetPointer({ soft: true });
    }, delayMs);
  };

  const onPointerDown = (event) => {
    if (reducedMotion?.matches || event?.pointerType !== "touch") return;
    if (event.isPrimary === false) return;
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    if (isInteractiveTarget(event.target)) {
      touchSession = null;
      return;
    }
    clearTouchTimers();
    touchSession = {
      pointerId: event.pointerId ?? 0,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lock: null
    };
  };

  const onPointerMove = (event) => {
    if (reducedMotion?.matches) return;
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    if (event.pointerType === "touch") {
      const pointerId = event.pointerId ?? 0;
      if (!touchSession || touchSession.pointerId !== pointerId) return;
      touchSession.lastX = event.clientX;
      touchSession.lastY = event.clientY;
      if (touchSession.lock === null) {
        const absX = Math.abs(event.clientX - touchSession.startX);
        const absY = Math.abs(event.clientY - touchSession.startY);
        if (absX < TOUCH_LOCK_PX && absY < TOUCH_LOCK_PX) return;
        if (absX >= TOUCH_LOCK_PX && absX >= absY * TOUCH_HORIZONTAL_RATIO) {
          touchSession.lock = "horizontal";
          setTouchState("active");
        } else {
          touchSession.lock = "vertical";
          return;
        }
      } else if (touchSession.lock !== "horizontal") {
        return;
      }
      if (pointerFrame !== null) return;
      const nextX = event.clientX;
      const nextY = event.clientY;
      pointerFrame = win.requestAnimationFrame(() => {
        pointerFrame = null;
        if (disposed || touchSession?.lock !== "horizontal") return;
        applyPointerAt(nextX, nextY);
      });
      return;
    }
    if (pointerFrame !== null) return;
    const nextX = event.clientX;
    const nextY = event.clientY;
    pointerFrame = win.requestAnimationFrame(() => {
      pointerFrame = null;
      if (disposed) return;
      applyPointerAt(nextX, nextY);
    });
  };

  const onPointerUp = (event) => {
    if (event?.pointerType !== "touch") return;
    const pointerId = event.pointerId ?? 0;
    if (!touchSession || touchSession.pointerId !== pointerId) return;
    const session = touchSession;
    touchSession = null;
    pointerFrame = clearFrame(win, pointerFrame);
    if (reducedMotion?.matches) {
      resetPointer();
      return;
    }
    const endX = Number.isFinite(event.clientX) ? event.clientX : session.lastX;
    const endY = Number.isFinite(event.clientY) ? event.clientY : session.lastY;
    if (session.lock === "horizontal") {
      applyPointerAt(endX, endY);
      scheduleTouchReset(TOUCH_DRAG_HOLD_MS);
      return;
    }
    if (
      session.lock === null
      && !isInteractiveTarget(event.target)
      && Math.hypot(endX - session.startX, endY - session.startY) <= TOUCH_TAP_MAX_MOVE_PX
    ) {
      setTouchState("active");
      applyPointerAt(endX, endY);
      scheduleTouchReset(TOUCH_TAP_HOLD_MS);
      return;
    }
    if (pointerX !== 0 || pointerY !== 0) resetPointer({ soft: true });
    else setTouchState(null);
  };

  const onPointerCancel = (event) => {
    if (event?.pointerType && event.pointerType !== "touch") return;
    if (!touchSession && pointerX === 0 && pointerY === 0) return;
    touchSession = null;
    resetPointer({ soft: pointerX !== 0 || pointerY !== 0 });
  };

  const onPointerLeave = (event) => {
    if (event?.pointerType === "touch") {
      if (!touchSession) return;
      const wasHorizontal = touchSession.lock === "horizontal";
      touchSession = null;
      pointerFrame = clearFrame(win, pointerFrame);
      if (wasHorizontal) scheduleTouchReset(TOUCH_DRAG_HOLD_MS);
      else if (pointerX !== 0 || pointerY !== 0) resetPointer({ soft: true });
      return;
    }
    resetPointer();
  };

  const onKeydown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault?.();
    setTime(currentTime === "day" ? "night" : "day");
  };

  const onTimeClick = (event) => setTime(event.currentTarget.dataset.teaTime);

  const onCupClick = () => {
    scene.classList.remove("is-steaming");
    cupFrame = clearFrame(win, cupFrame);
    laughTimer = clearTimer(win, laughTimer);
    applyExpression("laugh");
    scene.classList.add("is-laughing");
    cupFrame = win.requestAnimationFrame(() => {
      cupFrame = null;
      if (disposed) return;
      scene.classList.add("is-steaming");
      steamTimer = clearTimer(win, steamTimer);
      steamTimer = win.setTimeout(() => {
        steamTimer = null;
        scene.classList.remove("is-steaming");
      }, 1400);
    });
    laughTimer = win.setTimeout(() => {
      laughTimer = null;
      applyExpression("neutral");
      scene.classList.remove("is-laughing");
    }, 1800);
    showCaption(teaRoomMessages.cup);
  };

  const onReducedMotionChange = () => {
    if (reducedMotion?.matches) {
      stopBlink();
      resetPointer();
    } else {
      scheduleBlink();
      applyRigParameters();
    }
    updateStatus();
  };
  const onWindowBlur = () => resetPointer();

  timeButtons.forEach((button) => button.addEventListener("click", onTimeClick));
  cup.addEventListener("click", onCupClick);
  scene.addEventListener("pointerdown", onPointerDown, { passive: true });
  scene.addEventListener("pointermove", onPointerMove, { passive: true });
  scene.addEventListener("pointerup", onPointerUp, { passive: true });
  scene.addEventListener("pointercancel", onPointerCancel, { passive: true });
  scene.addEventListener("pointerleave", onPointerLeave, { passive: true });
  scene.addEventListener("keydown", onKeydown);
  win.addEventListener?.("blur", onWindowBlur, { passive: true });
  character?.addEventListener("error", onCharacterError, true);
  if (typeof reducedMotion?.addEventListener === "function") {
    reducedMotion.addEventListener("change", onReducedMotionChange);
  } else {
    reducedMotion?.addListener?.(onReducedMotionChange);
  }
  setTime(currentTime);

  return () => {
    disposed = true;
    captionTimer = clearTimer(win, captionTimer);
    laughTimer = clearTimer(win, laughTimer);
    steamTimer = clearTimer(win, steamTimer);
    stopBlink();
    pointerFrame = clearFrame(win, pointerFrame);
    cupFrame = clearFrame(win, cupFrame);
    scene.classList.remove("is-steaming", "is-laughing");
    resetPointer();
    timeButtons.forEach((button) => button.removeEventListener("click", onTimeClick));
    cup.removeEventListener("click", onCupClick);
    scene.removeEventListener("pointerdown", onPointerDown);
    scene.removeEventListener("pointermove", onPointerMove);
    scene.removeEventListener("pointerup", onPointerUp);
    scene.removeEventListener("pointercancel", onPointerCancel);
    scene.removeEventListener("pointerleave", onPointerLeave);
    scene.removeEventListener("keydown", onKeydown);
    win.removeEventListener?.("blur", onWindowBlur);
    character?.removeEventListener("error", onCharacterError, true);
    if (typeof reducedMotion?.removeEventListener === "function") {
      reducedMotion.removeEventListener("change", onReducedMotionChange);
    } else {
      reducedMotion?.removeListener?.(onReducedMotionChange);
    }
  };
}
