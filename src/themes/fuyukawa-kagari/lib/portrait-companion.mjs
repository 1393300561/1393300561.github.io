const art = "/themes/fuyukawa-kagari/assets/";
const yayaV2 = "about/daniya/yaya-v2/";
export const portraitModelContract = Object.freeze({
  mode: "portrait-v2",
  neutral: "about/daniya/yaya-companion.webp",
  laugh: "about/daniya/yaya-companion-laugh.webp",
  live2dModel: "/themes/fuyukawa-kagari/live2d/yaya/model3.json",
  fallback: "profile.webp",
  layered: Object.freeze({
    mode: "layered-web-preview",
    composite: yayaV2 + "yaya-companion-v2.webp",
    plate: Object.freeze({ src: yayaV2 + "base.webp", width: 984, height: 899 }),
    canvas: Object.freeze({ width: 1312, height: 1199 }),
    layers: Object.freeze([
      Object.freeze({ state: "neutral", part: "left-eye", src: yayaV2 + "neutral-left-eye.webp", bounds: Object.freeze([268, 468, 95, 63]) }),
      Object.freeze({ state: "neutral", part: "right-eye", src: yayaV2 + "neutral-right-eye.webp", bounds: Object.freeze([411, 416, 105, 58]) }),
      Object.freeze({ state: "neutral", part: "smile", src: yayaV2 + "neutral-smile.webp", bounds: Object.freeze([406, 539, 70, 39]) }),
      Object.freeze({ state: "laugh", part: "left-eye", src: yayaV2 + "laugh-left-eye.webp", bounds: Object.freeze([274, 480, 94, 52]) }),
      Object.freeze({ state: "laugh", part: "right-eye", src: yayaV2 + "laugh-right-eye.webp", bounds: Object.freeze([410, 422, 109, 53]) }),
      Object.freeze({ state: "laugh", part: "mouth", src: yayaV2 + "laugh-mouth.webp", bounds: Object.freeze([408, 537, 69, 49]) })
    ])
  })
});

const portraitAssets = {
  neutral: art + portraitModelContract.neutral,
  laugh: art + portraitModelContract.laugh,
  fallback: art + portraitModelContract.fallback,
  composite: art + portraitModelContract.layered.composite,
  plate: art + portraitModelContract.layered.plate.src,
  layers: portraitModelContract.layered.layers.map((layer) => ({ ...layer, src: art + layer.src }))
};
const greetings = [
  "蜡烛点好啦，先许个愿吧。",
  "这颗泡沫星星，送给台下的你。",
  "给你留了最大的一块草莓蛋糕！",
  "谢幕后，要不要一起去看星星？",
  "嘘，别把愿望说出来呀。"
];

export function bubblePosition(box, width, height, viewportWidth, viewportHeight) {
  const gap = 10;
  const clamp = (v, max) => Math.min(Math.max(8, max - 8), Math.max(8, v));
  let x = box.left + box.width + gap;
  let y = box.top + (box.height - height) / 2;
  if (x + width > viewportWidth - 8) {
    x = box.left - width - gap;
    if (x < 8) {
      x = box.left + (box.width - width) / 2;
      y = box.top - height - gap;
      if (y < 8) y = box.top + box.height + gap;
    }
  }
  return {
    left: Math.round(clamp(x, viewportWidth - width) - box.left),
    top: Math.round(clamp(y, viewportHeight - height) - box.top)
  };
}

export function portraitLayerPlacement(bounds, canvas = portraitModelContract.layered.canvas) {
  const [x, y, width, height] = bounds;
  const percent = (value, total) => (value / total * 100).toFixed(4) + "%";
  return `left:${percent(x, canvas.width)};top:${percent(y, canvas.height)};width:${percent(width, canvas.width)};height:${percent(height, canvas.height)}`;
}

export function mountPortrait({ name, css, hide }) {
  const root = document.createElement("div");
  root.id = "waifu";
  root.className = "stage-portrait portrait-v2";
  root.dataset.companionRuntime = portraitModelContract.mode;
  root.dataset.portraitRender = "layered";
  root.dataset.portraitState = "neutral";
  const { plate, canvas } = portraitModelContract.layered;
  const expressionMarkup = portraitAssets.layers.map(({ state, part, src, bounds }) => {
    const [x, y, width, height] = bounds;
    return `<img class="portrait-surface" data-expression="${state}" data-portrait-layer="${part}" alt="" draggable="false" decoding="async" width="${width}" height="${height}" src="${src}" style="${portraitLayerPlacement(bounds, canvas)}" />`;
  }).join("");
  root.innerHTML = `
    <button type="button" id="live2d" aria-describedby="waifu-tips">
      <span class="portrait-window" aria-hidden="true">
        <span class="portrait-aura"></span>
        <span class="portrait-layer">
          <span class="portrait-sheet">
            <img class="portrait-plate" alt="" draggable="false" decoding="async" width="${plate.width}" height="${plate.height}" src="${portraitAssets.plate}" />
            ${expressionMarkup}
          </span>
          <img class="portrait-legacy" alt="" draggable="false" decoding="async" />
        </span>
        <span class="portrait-shine"></span>
      </span>
      <span class="portrait-floor-anchor" aria-hidden="true"></span>
      <span class="portrait-lights" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></span>
    </button>
    <div id="waifu-tips" role="status" aria-live="polite"></div>
    <div id="waifu-tool">
      <a download="birthday.webp" title="保存立绘" aria-label="保存立绘"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l2 3h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3zm4 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" fill-rule="evenodd"/></svg></a>
      <button type="button" title="收起看板娘" aria-label="收起看板娘"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4 12 10 18 4 20 6 14 12 20 18 18 20 12 14 6 20 4 18 10 12 4 6Z"/></svg></button>
    </div>`;
  // Keep the lazy style with its owner through Astro page swaps.
  const style = document.createElement("style");
  style.textContent = css;
  root.append(style);
  const button = root.querySelector("#live2d");
  button.setAttribute("aria-label", name + "看板娘，点击对话，拖动可移动");
  const tips = root.querySelector("#waifu-tips");
  const layeredImages = [...button.querySelectorAll(".portrait-sheet img")];
  const legacyImage = button.querySelector(".portrait-legacy");
  const save = root.querySelector("a");
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let timer, welcome, laughTimer, frame = 0, previous = -1, press, suppressClick = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stage = document.querySelector(".birthday-stage");
  const dock = () => {
    if (!stage) return;
    // Align with the bottom of the opening illustration, above the gallery controls.
    const end = stage.getBoundingClientRect().bottom + window.scrollY;
    root.style.setProperty("--stage-end", Math.round(end) + "px");
    const action = stage.querySelector(".stage-actions");
    if (!action) return;
    const floor = action.getBoundingClientRect().bottom + window.scrollY;
    const room = Math.floor(Math.min(end + 6, window.innerHeight - 20) - floor - 12);
    root.classList.toggle("dock-right", room < 86);
    root.style.setProperty("--stage-room", (room < 86 ? 168 : room) + "px");
  };
  const alignTools = () => {
    const box = root.getBoundingClientRect();
    root.classList.toggle("tools-below", box.top < 48);
    root.classList.toggle("tools-left", box.left >= 46 && box.left < window.innerWidth / 2);
  };
  const place = () => {
    if (!tips.classList.contains("waifu-tips-active")) return;
    const offset = bubblePosition(root.getBoundingClientRect(), tips.offsetWidth, tips.offsetHeight,
      window.innerWidth, window.innerHeight);
    tips.style.setProperty("left", offset.left + "px", "important");
    tips.style.top = offset.top + "px";
  };
  const dismiss = () => {
    clearTimeout(timer);
    clearTimeout(welcome);
    tips.classList.remove("waifu-tips-active");
    root.classList.remove("is-speaking");
  };
  const setSaveTarget = (href, filename) => {
    save.href = href;
    save.download = filename;
  };
  const setExpression = (state) => {
    root.classList.toggle("is-laughing", state === "laugh");
    root.dataset.portraitState = state;
    if (root.dataset.portraitRender === "flat") {
      legacyImage.src = state === "laugh" ? portraitAssets.laugh : portraitAssets.neutral;
    }
  };
  const showFlatFallback = () => {
    if (root.dataset.portraitRender !== "layered") return;
    root.dataset.portraitRender = "flat";
    setSaveTarget(portraitAssets.neutral, "yaya-companion.webp");
    legacyImage.src = root.dataset.portraitState === "laugh" ? portraitAssets.laugh : portraitAssets.neutral;
  };
  const showProfileFallback = () => {
    if (root.dataset.portraitRender === "profile") return;
    root.dataset.portraitRender = "profile";
    setSaveTarget(portraitAssets.fallback, "profile.webp");
    legacyImage.src = portraitAssets.fallback;
  };
  const showLaugh = () => {
    clearTimeout(laughTimer);
    setExpression("laugh");
    laughTimer = setTimeout(() => setExpression("neutral"), 1800);
  };
  const speak = (message) => {
    dismiss();
    if (!message) {
      const count = greetings.length;
      previous = previous < 0 ? Math.floor(Math.random() * count)
        : (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
      message = greetings[previous];
    }
    alignTools();
    tips.textContent = message;
    tips.classList.add("waifu-tips-active");
    place();
    root.classList.add("is-speaking");
    timer = setTimeout(dismiss, 4200);
  };

  // Keep pointer movement separate from activation so dragging never triggers a greeting.
  button.addEventListener("pointerdown", (e) => {
    if (e.isPrimary && e.button === 0) press = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, options);
  root.addEventListener("pointermove", (e) => {
    if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
      press = null;
      suppressClick = true;
      dismiss();
    }
  }, options);
  root.addEventListener("pointercancel", () => { press = null; }, options);
  button.addEventListener("click", (e) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (e.detail === 0 || press || e.isTrusted) {
      showLaugh();
      speak();
    }
    press = null;
  }, options);
  button.addEventListener("pointerenter", () => root.classList.add("is-hovering"), options);
  button.addEventListener("pointerleave", () => root.classList.remove("is-hovering"), options);
  root.querySelector("#waifu-tool button").addEventListener("click", hide, options);
  root.addEventListener("pointerenter", alignTools, options);
  root.addEventListener("pointerup", alignTools, options);
  root.addEventListener("focusin", alignTools, options);
  window.addEventListener("resize", () => {
    dock();
    requestAnimationFrame(() => { alignTools(); place(); });
  }, options);
  window.addEventListener("pointermove", (e) => {
    if (frame || reduced.matches || e.pointerType !== "mouse" || e.buttons ||
        !root.classList.contains("waifu-active")) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const box = root.getBoundingClientRect();
      const axis = (n) => Math.max(-1, Math.min(1, n / 320));
      button.style.setProperty("--look-x", (axis(e.clientX - box.left - box.width / 2) * 2.6).toFixed(2) + "%");
      button.style.setProperty("--look-y", (axis(e.clientY - box.top - box.height / 2) * 1.8).toFixed(2) + "%");
    });
  }, { ...options, passive: true });

  layeredImages.forEach((image) => {
    image.addEventListener("error", showFlatFallback, { ...options, once: true });
  });
  legacyImage.addEventListener("error", () => {
    if (root.dataset.portraitRender === "flat") showProfileFallback();
  }, options);
  setSaveTarget(portraitAssets.composite, "yaya-companion-v2.webp");
  dock();
  document.body.append(root);
  welcome = setTimeout(() => {
    if (root.classList.contains("waifu-active")) speak("欢迎回来，今天也给你留了前排的座位！");
  }, 750);
  return {
    speak, dismiss,
    destroy() {
      controller.abort();
      dismiss();
      clearTimeout(laughTimer);
      cancelAnimationFrame(frame);
      root.remove();
    }
  };
}
