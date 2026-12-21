export const teaRoomMessages = Object.freeze({
  day: "午后的光线刚好，茶还温着。",
  night: "夜色落在窗沿，适合把今天慢慢收好。",
  cup: "叮，给你添了一盏热茶。"
});

export const teaRoomCharacterAssets = Object.freeze({
  neutral: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion.webp",
  laugh: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-companion-laugh.webp",
  profile: "/themes/fuyukawa-kagari/assets/profile.webp",
  plate: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/base.webp",
  layers: Object.freeze([
    Object.freeze({ state: "neutral", part: "left-eye", src: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/neutral-left-eye.webp", bounds: Object.freeze([268, 468, 95, 63]) }),
    Object.freeze({ state: "neutral", part: "right-eye", src: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/neutral-right-eye.webp", bounds: Object.freeze([411, 416, 105, 58]) }),
    Object.freeze({ state: "neutral", part: "smile", src: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/neutral-smile.webp", bounds: Object.freeze([406, 539, 70, 39]) }),
    Object.freeze({ state: "laugh", part: "left-eye", src: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/laugh-left-eye.webp", bounds: Object.freeze([274, 480, 94, 52]) }),
    Object.freeze({ state: "laugh", part: "right-eye", src: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/laugh-right-eye.webp", bounds: Object.freeze([410, 422, 109, 53]) }),
    Object.freeze({ state: "laugh", part: "mouth", src: "/themes/fuyukawa-kagari/assets/about/daniya/yaya-v2/laugh-mouth.webp", bounds: Object.freeze([408, 537, 69, 49]) })
  ]),
  canvas: Object.freeze({ width: 1312, height: 1199 }),
  plateIntrinsic: Object.freeze({ width: 984, height: 899 })
});

export function normalizeTeaTime(value) {
  return value === "night" ? "night" : "day";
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

const expressionMarkup = teaRoomCharacterAssets.layers.map(({ state, part, src, bounds }) =>
  `<img class="tea-room-expression" data-tea-render-layer data-expression="${state}" data-tea-part="${part}" src="${src}" style="${layerPlacement(bounds)}" alt="" width="${bounds[2]}" height="${bounds[3]}" loading="lazy" decoding="async" draggable="false" />`
).join("");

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
    <div class="tea-room-character" data-tea-character data-tea-render="layered" data-tea-expression="neutral">
      <span class="tea-room-character-glow" aria-hidden="true"></span>
      <span class="tea-room-portrait" role="img" aria-label="角色在茶室窗边托腮，轻敲茶杯会露出笑容">
        <span class="tea-room-portrait-sheet" aria-hidden="true">
          <img class="tea-room-portrait-plate" data-tea-render-layer src="${teaRoomCharacterAssets.plate}" alt="" width="${teaRoomCharacterAssets.plateIntrinsic.width}" height="${teaRoomCharacterAssets.plateIntrinsic.height}" loading="lazy" decoding="async" draggable="false" />
          ${expressionMarkup}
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
    <span class="tea-room-live-status"><i aria-hidden="true"></i><span data-tea-status>午后 · 指针视差</span></span>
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
  let renderMode = character?.dataset.teaRender || "layered";
  let disposed = false;
  let captionTimer = null;
  let laughTimer = null;
  let steamTimer = null;
  let pointerFrame = null;
  let cupFrame = null;
  const reducedMotion = win.matchMedia?.("(prefers-reduced-motion: reduce)");

  const applyExpression = (next = "neutral") => {
    expression = next === "laugh" ? "laugh" : "neutral";
    if (character) character.dataset.teaExpression = expression;
    if (renderMode === "flat" && fallbackImage) {
      fallbackImage.src = expression === "laugh" ? teaRoomCharacterAssets.laugh : teaRoomCharacterAssets.neutral;
    }
  };

  const showFlatFallback = () => {
    if (!character || renderMode !== "layered") return;
    renderMode = "flat";
    character.dataset.teaRender = "flat";
    scene.classList.remove("is-laughing");
    if (fallbackImage) {
      fallbackImage.src = expression === "laugh" ? teaRoomCharacterAssets.laugh : teaRoomCharacterAssets.neutral;
    }
  };

  const showProfileFallback = () => {
    if (!character || renderMode === "profile" || renderMode === "hidden") return;
    renderMode = "profile";
    character.dataset.teaRender = "profile";
    scene.classList.remove("is-laughing");
    if (fallbackImage) fallbackImage.src = teaRoomCharacterAssets.profile;
  };

  const showHiddenFallback = () => {
    if (!character) return;
    renderMode = "hidden";
    character.dataset.teaRender = "hidden";
    scene.classList.remove("is-laughing");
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
    const mode = reducedMotion?.matches ? "静态光影" : "指针视差";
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

  const resetPointer = () => {
    pointerFrame = clearFrame(win, pointerFrame);
    scene.style.setProperty("--tea-x", "0");
    scene.style.setProperty("--tea-y", "0");
  };

  const onPointerMove = (event) => {
    if (reducedMotion?.matches || event.pointerType === "touch" || pointerFrame !== null) return;
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    pointerFrame = win.requestAnimationFrame(() => {
      pointerFrame = null;
      if (disposed) return;
      const axes = pointerAxes(event.clientX, event.clientY, scene.getBoundingClientRect());
      scene.style.setProperty("--tea-x", String(axes.x));
      scene.style.setProperty("--tea-y", String(axes.y));
    });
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
    if (reducedMotion?.matches) resetPointer();
    updateStatus();
  };
  const onWindowBlur = () => resetPointer();

  timeButtons.forEach((button) => button.addEventListener("click", onTimeClick));
  cup.addEventListener("click", onCupClick);
  scene.addEventListener("pointermove", onPointerMove, { passive: true });
  scene.addEventListener("pointerleave", resetPointer, { passive: true });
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
    pointerFrame = clearFrame(win, pointerFrame);
    cupFrame = clearFrame(win, cupFrame);
    scene.classList.remove("is-steaming", "is-laughing");
    resetPointer();
    timeButtons.forEach((button) => button.removeEventListener("click", onTimeClick));
    cup.removeEventListener("click", onCupClick);
    scene.removeEventListener("pointermove", onPointerMove);
    scene.removeEventListener("pointerleave", resetPointer);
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