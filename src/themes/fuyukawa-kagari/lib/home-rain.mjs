(() => {
      window.__yuimiHomeRainCleanup?.();
      const cleanupTasks = [];
      window.__yuimiHomeRainCleanup = () => {
        cleanupTasks.splice(0).forEach((cleanup) => cleanup());
      };

      const stage = document.querySelector("[data-tag-rain]");
      const canvas = document.querySelector("[data-tag-rain-canvas]");
      if (!stage || !canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const labels = (() => {
        try {
          const parsed = JSON.parse(stage.dataset.tags || "[]");
          return [...new Set(Array.isArray(parsed) ? parsed : [])];
        } catch {
          return [];
        }
      })();

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      const performanceProfile = document.documentElement.dataset.yuimiPerformance ?? "full";
      const mobilePerformance = performanceProfile !== "full";
      const litePerformance = performanceProfile === "lite";
      const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const effectiveType = String(connection?.effectiveType || "").toLowerCase();
      const constrainedNetwork = Boolean(connection?.saveData) || /(^|-)2g$/.test(effectiveType);
      const pigImage = new Image();
      pigImage.src = "/themes/fuyukawa-kagari/assets/mini-pig-scroll.webp";
      const emojiPool = ["🐖", "🎂", "🍑", "❤️"];
      const dateTarget = document.querySelector("[data-home-date]");
      const timeTarget = document.querySelector("[data-home-time]");
      const weatherTarget = document.querySelector("[data-home-weather]");
      const locationCacheKey = "yuimi-home-local-signal-v4";
      const locationCacheTtl = 1000 * 60 * 60 * 12;
      const tencentMapKey = "PDHBZ-Q6QAT-W7NXN-VIUTJ-PPEUV-C5F3P";
      let weatherIdleHandle = 0;
      let weatherTimer = 0;
      let weatherController = null;
      const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "系统时区";
      const browserTimeZoneLabel = () => `浏览器时区 · ${browserTimeZone}`;
      const weatherCodeText = {
        0: "晴",
        1: "大致晴朗",
        2: "少云",
        3: "阴",
        45: "雾",
        48: "霜雾",
        51: "毛毛雨",
        53: "毛毛雨",
        55: "毛毛雨",
        61: "小雨",
        63: "中雨",
        65: "大雨",
        71: "小雪",
        73: "中雪",
        75: "大雪",
        80: "阵雨",
        81: "阵雨",
        82: "强阵雨",
        95: "雷雨",
        96: "雷雨夹冰雹",
        99: "雷雨夹冰雹"
      };

      const readJsonCache = (key) => {
        try {
          return JSON.parse(localStorage.getItem(key) ?? "{}");
        } catch {
          return {};
        }
      };

      const writeJsonCache = (key, value) => {
        try {
          localStorage.setItem(key, JSON.stringify(value));
        } catch {
          // ignore storage failures in private browsing
        }
      };

      const requestJsonp = (url, params = {}, timeout = 3500, signal, prefix = "yuimiJsonp") => {
        const callbackName = `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
        const query = new URLSearchParams({ ...params, callback: callbackName });
        const separator = url.includes("?") ? "&" : "?";
        const script = document.createElement("script");

        return new Promise((resolve, reject) => {
          let settled = false;
          let timer = 0;

          const cleanup = () => {
            window.clearTimeout(timer);
            signal?.removeEventListener("abort", onAbort);
            delete window[callbackName];
            script.remove();
          };

          const finish = (callback) => {
            if (settled) return;
            settled = true;
            cleanup();
            callback();
          };

          const onAbort = () => finish(() => reject(new DOMException("Request aborted", "AbortError")));
          if (signal?.aborted) {
            onAbort();
            return;
          }
          signal?.addEventListener("abort", onAbort, { once: true });
          timer = window.setTimeout(() => finish(() => reject(new Error("JSONP timeout"))), timeout);

          window[callbackName] = (data) => {
            finish(() => resolve(data));
          };
          script.onerror = () => {
            finish(() => reject(new Error("JSONP failed")));
          };
          script.src = `${url}${separator}${query.toString()}`;
          document.head.appendChild(script);
        });
      };

      const fetchWithTimeout = async (url, options = {}, timeout = 4000, parentSignal) => {
        const controller = new AbortController();
        const abort = () => controller.abort();
        if (parentSignal?.aborted) abort();
        else parentSignal?.addEventListener("abort", abort, { once: true });
        const timer = window.setTimeout(abort, timeout);
        try {
          return await fetch(url, { ...options, signal: controller.signal });
        } finally {
          window.clearTimeout(timer);
          parentSignal?.removeEventListener("abort", abort);
        }
      };

      const formatSignalLocation = (adInfo) => {
        const parts = [adInfo?.province, adInfo?.city, adInfo?.district]
          .filter(Boolean)
          .filter((item, index, list) => list.indexOf(item) === index);
        if (!parts.length) return adInfo?.nation || "本地时区";
        return parts.join(" ");
      };

      const getTencentIpLocation = async (signal) => {
        const locationData = await requestJsonp("https://apis.map.qq.com/ws/location/v1/ip", {
          key: tencentMapKey,
          output: "jsonp"
        }, 3500, signal, "yuimiMapCallback");
        const result = locationData?.result;
        const location = result?.location;
        if (Number(locationData?.status) !== 0 || !location) throw new Error(locationData?.message || "Tencent location failed");
        return {
          place: formatSignalLocation(result.ad_info),
          latitude: Number(location.lat),
          longitude: Number(location.lng)
        };
      };

      const getFallbackIpLocation = async (signal) => {
        const response = await fetchWithTimeout("https://ipwho.is/?lang=zh-CN", {}, 3800, signal);
        if (!response.ok) throw new Error("Fallback location failed");
        const data = await response.json();
        if (!data?.success) throw new Error(data?.message || "Fallback location failed");
        const place = [data.region, data.city].filter(Boolean).join(" ") || data.country || "本地时区";
        return {
          place,
          latitude: Number(data.latitude),
          longitude: Number(data.longitude)
        };
      };

      const getIpLocation = async (signal) => {
        try {
          return await getTencentIpLocation(signal);
        } catch {
          return getFallbackIpLocation(signal);
        }
      };

      const getTimezoneLocation = () => {
        const timezone = browserTimeZone;
        const presets = {
          "Asia/Shanghai": { place: "上海时区", latitude: 31.2304, longitude: 121.4737 },
          "Asia/Tokyo": { place: "东京时区", latitude: 35.6762, longitude: 139.6503 },
          "Asia/Hong_Kong": { place: "香港时区", latitude: 22.3193, longitude: 114.1694 },
          "Asia/Taipei": { place: "台北时区", latitude: 25.033, longitude: 121.5654 }
        };
        return presets[timezone] ?? { place: timezone, latitude: Number.NaN, longitude: Number.NaN };
      };

      const updateHomeWeather = async () => {
        if (!weatherTarget) return;
        const cached = readJsonCache(locationCacheKey);
        if (cached.label && Date.now() - Number(cached.updatedAt ?? 0) < locationCacheTtl) {
          weatherTarget.textContent = cached.label;
          return;
        }
        ["yuimi-home-local-signal-v1", "yuimi-home-local-signal-v2", "yuimi-home-local-signal-v3"].forEach((oldKey) => {
          if (localStorage.getItem(oldKey)) localStorage.removeItem(oldKey);
        });

        weatherController?.abort();
        weatherController = new AbortController();
        const signal = weatherController.signal;
        weatherTarget.textContent = "定位电波接收中...";
        let location;
        try {
          location = performanceProfile === "full" && !constrainedNetwork
            ? await getIpLocation(signal)
            : getTimezoneLocation();
        } catch {
          location = getTimezoneLocation();
        }

        try {
          if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) {
            throw new Error("No location");
          }

          const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
          weatherUrl.searchParams.set("latitude", String(location.latitude));
          weatherUrl.searchParams.set("longitude", String(location.longitude));
          weatherUrl.searchParams.set("current", "temperature_2m,weather_code");
          weatherUrl.searchParams.set("timezone", "auto");
          weatherUrl.searchParams.set("forecast_days", "1");
          const weatherResponse = await fetchWithTimeout(weatherUrl, {}, 4500, signal);
          if (!weatherResponse.ok) throw new Error("Weather failed");
          const weatherData = await weatherResponse.json();
          const current = weatherData.current ?? {};
          const temperature = Number(current.temperature_2m);
          const weatherText = weatherCodeText[current.weather_code] ?? "天气";
          const label = Number.isFinite(temperature)
            ? `IP定位 · ${location.place} · ${Math.round(temperature)}°C ${weatherText}`
            : `IP定位 · ${location.place} · 天气信号微弱`;
          weatherTarget.textContent = label;
          writeJsonCache(locationCacheKey, {
            label,
            place: location.place,
            latitude: location.latitude,
            longitude: location.longitude,
            updatedAt: Date.now()
          });
        } catch {
          if (signal.aborted) return;
          const label = `${browserTimeZoneLabel()} · 天气暂不可用`;
          weatherTarget.textContent = label;
          writeJsonCache(locationCacheKey, {
            label,
            place: location.place,
            latitude: location.latitude,
            longitude: location.longitude,
            updatedAt: Date.now()
          });
        } finally {
          if (weatherController?.signal === signal) weatherController = null;
        }
      };

      const scheduleHomeWeather = () => {
        if (!weatherTarget) return;
        const cached = readJsonCache(locationCacheKey);
        if (cached.label && Date.now() - Number(cached.updatedAt ?? 0) < locationCacheTtl) {
          weatherTarget.textContent = cached.label;
          return;
        }
        if (connection?.saveData) {
          weatherTarget.textContent = `${browserTimeZoneLabel()} · 省流量模式`;
          return;
        }

        const start = () => {
          weatherIdleHandle = 0;
          weatherTimer = 0;
          void updateHomeWeather();
        };
        if (!mobilePerformance && window.requestIdleCallback) {
          weatherIdleHandle = window.requestIdleCallback(start, { timeout: 2600 });
        } else {
          weatherTimer = window.setTimeout(start, mobilePerformance ? 1800 : 900);
        }
      };

      cleanupTasks.push(() => {
        if (weatherIdleHandle && window.cancelIdleCallback) window.cancelIdleCallback(weatherIdleHandle);
        if (weatherTimer) window.clearTimeout(weatherTimer);
        weatherIdleHandle = 0;
        weatherTimer = 0;
        weatherController?.abort();
        weatherController = null;
      });

      const homeDateFormatter = new Intl.DateTimeFormat("zh-CN", {
        timeZone: browserTimeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "long"
      });
      const homeTimeFormatter = new Intl.DateTimeFormat("zh-CN", {
        timeZone: browserTimeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });

      const updateHomeClock = () => {
        const now = new Date();
        if (dateTarget) dateTarget.textContent = homeDateFormatter.format(now);
        if (timeTarget) timeTarget.textContent = homeTimeFormatter.format(now);
      };
      let clockTimer = 0;
      const scheduleHomeClock = () => {
        if (clockTimer) window.clearTimeout(clockTimer);
        clockTimer = 0;
        if (document.visibilityState !== "visible") return;
        updateHomeClock();
        clockTimer = window.setTimeout(scheduleHomeClock, 1000);
      };
      const handleClockVisibility = () => scheduleHomeClock();
      scheduleHomeClock();
      document.addEventListener("visibilitychange", handleClockVisibility);
      cleanupTasks.push(() => {
        if (clockTimer) window.clearTimeout(clockTimer);
        document.removeEventListener("visibilitychange", handleClockVisibility);
      });
      scheduleHomeWeather();

      const palette = [
        { fill: "#fff5bf", stroke: "#f0c95a", ink: "#725d22" },
        { fill: "#ffddea", stroke: "#f2a8bd", ink: "#824759" },
        { fill: "#dff2ff", stroke: "#9fc8eb", ink: "#315a78" },
        { fill: "#dff5ea", stroke: "#9bd6b7", ink: "#315e49" },
        { fill: "#eee4ff", stroke: "#c9b8ef", ink: "#57467b" }
      ];

      const state = {
        bodies: [],
        queue: [],
        started: false,
        finishedDropping: false,
        fading: false,
        done: false,
        raf: 0,
        lastTime: 0,
        nextDrop: 0,
        lastDropAt: 0,
        width: 1,
        height: 1,
        stageHeight: 1,
        dpr: 1,
        fadeStart: 0,
        lastPaint: 0,
        visible: true
      };

      const random = (min, max) => min + Math.random() * (max - min);
      const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

      const measureTag = (label) => {
        ctx.save();
        ctx.font = "850 18px 'Cascadia Code', 'Fira Code', Consolas, sans-serif";
        const width = clamp(ctx.measureText(label).width + 46, 96, Math.min(260, state.width * 0.76));
        ctx.restore();
        return { width, height: 44 };
      };

      const makeTag = (label, index, position = null) => {
        const size = measureTag(label);
        const color = palette[index % palette.length];
        const radius = Math.max(size.width, size.height) * 0.34;
        return {
          type: "tag",
          label,
          color,
          width: size.width,
          height: size.height,
          radius,
          x: Number.isFinite(position?.x) ? position.x : random(radius + 12, state.width - radius - 12),
          y: Number.isFinite(position?.y) ? position.y : -random(60, 260),
          vx: random(-1.2, 1.2),
          vy: random(0.5, 1.8),
          angle: random(-0.3, 0.3),
          spin: random(-0.018, 0.018),
          alpha: 1,
          interactive: Boolean(position)
        };
      };

      const makePig = (index) => {
        const size = random(42, 58);
        const radius = size * 0.52;
        return {
          type: "pig",
          width: size,
          height: size * 0.78,
          radius,
          x: random(radius + 14, state.width - radius - 14),
          y: -random(80, 320),
          vx: random(-1.5, 1.5),
          vy: random(0.4, 1.6),
          angle: random(-0.35, 0.35),
          spin: random(-0.02, 0.02),
          alpha: 1,
          index,
          interactive: false
        };
      };

      const makeEmoji = (emoji, index, position = null) => {
        const size = random(38, 52);
        const radius = size * 0.58;
        return {
          type: "emoji",
          emoji,
          width: size,
          height: size,
          radius,
          x: Number.isFinite(position?.x) ? position.x : random(radius + 14, state.width - radius - 14),
          y: Number.isFinite(position?.y) ? position.y : -random(80, 320),
          vx: random(-1.4, 1.4),
          vy: random(0.4, 1.6),
          angle: random(-0.35, 0.35),
          spin: random(-0.02, 0.02),
          alpha: 1,
          index,
          interactive: Boolean(position)
        };
      };

      const resize = () => {
        const rect = stage.getBoundingClientRect();
        const dprCeiling = litePerformance ? 1 : mobilePerformance ? 1.15 : 2;
        state.dpr = clamp(window.devicePixelRatio || 1, 1, dprCeiling);
        state.width = Math.max(1, Math.floor(rect.width));
        state.stageHeight = Math.max(1, Math.floor(rect.height));
        state.height = state.stageHeight + 80;
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);
        canvas.style.width = state.width + "px";
        canvas.style.height = state.height + "px";
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      };

      const prepareQueue = () => {
        const tagBodies = labels.map(makeTag);
        const pigCount = Math.max(3, Math.min(4, Math.round(labels.length / 7)));
        const pigBodies = Array.from({ length: pigCount }, (_, index) => makePig(index));
        const emojiBodies = emojiPool.map((emoji, index) => makeEmoji(emoji, index));
        state.queue = [...tagBodies, ...pigBodies, ...emojiBodies].sort(() => Math.random() - 0.5);
      };

      const startRain = () => {
        if (document.documentElement.classList.contains("is-fuyukawa-transition-locked")) return;
        if (state.started || state.done || labels.length === 0) return;
        resize();
        prepareQueue();
        state.started = true;
        state.lastTime = performance.now();
        state.nextDrop = 0;
        stage.classList.add("is-raining");
        window.cancelAnimationFrame(state.raf);
        state.raf = window.requestAnimationFrame(tick);
      };

      const resetRain = () => {
        if (!state.started && !state.done && state.bodies.length === 0) return;
        window.cancelAnimationFrame(state.raf);
        state.bodies = [];
        state.queue = [];
        state.started = false;
        state.finishedDropping = false;
        state.fading = false;
        state.done = false;
        state.raf = 0;
        state.lastTime = performance.now();
        state.nextDrop = 0;
        state.lastDropAt = 0;
        state.fadeStart = 0;
        stage.classList.remove("is-raining", "is-fading");
        ctx.clearRect(0, 0, state.width, state.height);
      };

      const drawCapsule = (body) => {
        const r = body.height / 2;
        ctx.save();
        ctx.globalAlpha = body.alpha;
        ctx.translate(body.x, body.y);
        ctx.rotate(body.angle);
        ctx.beginPath();
        ctx.roundRect(-body.width / 2, -body.height / 2, body.width, body.height, r);
        ctx.fillStyle = body.color.fill;
        ctx.strokeStyle = body.color.stroke;
        ctx.lineWidth = 2;
        ctx.shadowColor = "rgba(98, 111, 133, 0.16)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 8;
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.stroke();
        ctx.fillStyle = body.color.ink;
        ctx.font = "850 18px 'Cascadia Code', 'Fira Code', Consolas, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(body.label, 0, 1, body.width - 34);
        ctx.restore();
      };

      const drawPig = (body) => {
        ctx.save();
        ctx.globalAlpha = body.alpha;
        ctx.translate(body.x, body.y);
        ctx.rotate(body.angle);
        if (pigImage.complete && pigImage.naturalWidth > 0) {
          ctx.drawImage(pigImage, -body.width / 2, -body.height / 2, body.width, body.height);
        } else {
          ctx.fillStyle = "#ffd5df";
          ctx.strokeStyle = "#ef9db3";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-body.width / 2, -body.height / 2, body.width, body.height, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#6f5160";
          ctx.font = "900 14px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("pig", 0, 1);
        }
        ctx.restore();
      };

      const drawEmoji = (body) => {
        ctx.save();
        ctx.globalAlpha = body.alpha;
        ctx.translate(body.x, body.y);
        ctx.rotate(body.angle);
        ctx.font = `${body.width}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(124, 71, 104, 0.22)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 6;
        ctx.fillText(body.emoji, 0, 1);
        ctx.restore();
      };

      const collideBodies = () => {
        for (let i = 0; i < state.bodies.length; i += 1) {
          for (let j = i + 1; j < state.bodies.length; j += 1) {
            const a = state.bodies[i];
            const b = state.bodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distance = Math.hypot(dx, dy) || 0.001;
            const minDistance = a.radius + b.radius;
            if (distance >= minDistance) continue;

            const nx = dx / distance;
            const ny = dy / distance;
            const overlap = (minDistance - distance) * 0.52;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const relVx = b.vx - a.vx;
            const relVy = b.vy - a.vy;
            const impulse = (relVx * nx + relVy * ny) * 0.62;
            if (impulse < 0) {
              a.vx += impulse * nx;
              a.vy += impulse * ny;
              b.vx -= impulse * nx;
              b.vy -= impulse * ny;
              a.spin *= 0.58;
              b.spin *= 0.58;
            }
          }
        }
      };

      const stepBody = (body, dt) => {
        const floor = state.stageHeight - 24;
        body.vy += 0.055 * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        body.angle += body.spin * dt;

        if (body.x - body.radius < 10) {
          body.x = body.radius + 10;
          body.vx = Math.abs(body.vx) * 0.52;
          body.spin *= 0.35;
        }
        if (body.x + body.radius > state.width - 10) {
          body.x = state.width - body.radius - 10;
          body.vx = -Math.abs(body.vx) * 0.52;
          body.spin *= 0.35;
        }
        if (body.y + body.radius > floor) {
          body.y = floor - body.radius;
          body.vy *= -0.16;
          body.vx *= 0.62;
          body.spin *= 0.18;
          if (Math.abs(body.vy) < 0.72) body.vy = 0;
          if (Math.abs(body.vx) < 0.16) body.vx = 0;
          if (Math.abs(body.spin) < 0.018) body.spin = 0;
        }

        if (Math.abs(body.vx) + Math.abs(body.vy) < 0.42) {
          body.spin *= 0.72;
          if (Math.abs(body.spin) < 0.02) body.spin = 0;
        }
      };

      const maybeFade = (now) => {
        if (!state.finishedDropping || state.fading) return;
        const calm = state.bodies.every((body) => Math.abs(body.vx) + Math.abs(body.vy) < 1.15);
        if (calm || now - state.lastDropAt > 4800) {
          state.fading = true;
          state.fadeStart = now;
          stage.classList.add("is-fading");
        }
      };

      const tick = (now) => {
        if (!state.visible) {
          state.raf = 0;
          return;
        }

        const minimumFrameInterval = litePerformance
          ? 1000 / 24
          : mobilePerformance
            ? 1000 / 30
            : 0;
        if (minimumFrameInterval && state.lastPaint && now - state.lastPaint < minimumFrameInterval) {
          state.raf = window.requestAnimationFrame(tick);
          return;
        }
        state.lastPaint = now;

        const dt = clamp((now - state.lastTime) / 16.67, 0.4, 2.1);
        state.lastTime = now;
        ctx.clearRect(0, 0, state.width, state.height);

        if (!state.finishedDropping && now >= state.nextDrop) {
          const next = state.queue.shift();
          if (next) {
            state.bodies.push(next);
            state.lastDropAt = now;
            state.nextDrop = now + random(120, 220);
          } else {
            state.finishedDropping = true;
            state.lastDropAt = now;
          }
        }

        state.bodies.forEach((body) => stepBody(body, dt));
        for (let i = 0; i < (mobilePerformance ? 2 : 3); i += 1) collideBodies();

        if (state.fading) {
          const fade = clamp((now - state.fadeStart) / 5200, 0, 1);
          state.bodies.forEach((body) => {
            body.alpha = 1 - fade;
            body.y += fade * 0.05 * dt;
          });
          if (fade >= 1) {
            state.done = true;
            stage.classList.remove("is-raining", "is-fading");
            ctx.clearRect(0, 0, state.width, state.height);
            window.cancelAnimationFrame(state.raf);
            return;
          }
        }

        state.bodies.forEach((body) => {
          if (body.type === "pig") drawPig(body);
          else if (body.type === "emoji") drawEmoji(body);
          else drawCapsule(body);
        });

        maybeFade(now);
        state.raf = window.requestAnimationFrame(tick);
      };

      const shouldStart = () => {
        const rect = stage.getBoundingClientRect();
        const viewport = window.innerHeight || document.documentElement.clientHeight;
        return rect.top <= viewport * 0.46 && rect.bottom >= viewport * 0.34;
      };

      const isAtPageTop = () => {
        const top = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
        return top <= 4;
      };

      const onScroll = () => {
        if (isAtPageTop()) {
          resetRain();
          return;
        }
        if (shouldStart()) startRain();
      };

      const maxInteractiveBodies = 8;
      const onStageClick = (event) => {
        if (event.button !== 0) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        resize();
        if (state.done) {
          state.bodies = [];
          state.queue = [];
        }
        state.bodies.forEach((body) => { body.alpha = 1; });
        const x = clamp(event.clientX - rect.left, 28, Math.max(28, state.width - 28));
        const y = clamp(event.clientY - rect.top, 42, Math.max(42, state.stageHeight - 54));
        const spawnEmoji = Math.random() < 0.64;
        const index = Math.floor(Math.random() * emojiPool.length);
        const label = labels.length ? labels[Math.floor(Math.random() * labels.length)] : "泡沫星星";
        const body = spawnEmoji
          ? makeEmoji(emojiPool[index], index, { x, y })
          : makeTag(label, index, { x, y });
        body.interactive = true;
        body.vx = random(-1.8, 1.8);
        body.vy = random(-3.4, -1.8);
        body.spin = random(-0.028, 0.028);
        state.bodies.push(body);
        const interactiveBodies = state.bodies.filter((item) => item.interactive);
        while (interactiveBodies.length > maxInteractiveBodies) {
          const oldest = interactiveBodies.shift();
          const oldIndex = state.bodies.indexOf(oldest);
          if (oldIndex >= 0) state.bodies.splice(oldIndex, 1);
        }
        state.started = true;
        state.finishedDropping = true;
        state.fading = false;
        state.done = false;
        state.lastDropAt = performance.now();
        state.lastTime = performance.now();
        stage.classList.add("is-raining", "is-interactive");
        if (!state.raf) state.raf = window.requestAnimationFrame(tick);
      };

      resize();
      if (reduceMotion.matches) {
        stage.classList.add("is-reduced-motion");
      } else {
        const observer = "IntersectionObserver" in window
          ? new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              startRain();
              observer.disconnect();
            }
          }, { rootMargin: "-34% 0px -42% 0px", threshold: 0.02 })
          : null;
        observer?.observe(stage);
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("fuyukawa:home-scene-ready", onScroll);
        cleanupTasks.push(() => {
          observer?.disconnect();
          window.removeEventListener("scroll", onScroll);
          document.removeEventListener("fuyukawa:home-scene-ready", onScroll);
        });
        onScroll();
      }
      const onResize = () => {
        resize();
        state.bodies.forEach((body) => {
          body.x = clamp(body.x, body.radius + 10, state.width - body.radius - 10);
          body.y = Math.min(body.y, state.stageHeight - 24 - body.radius);
        });
      };
      const onVisibilityChange = () => {
        state.visible = document.visibilityState === "visible";
        state.lastTime = performance.now();
        if (!state.visible) {
          window.cancelAnimationFrame(state.raf);
          state.raf = 0;
        } else if (state.started && !state.done && !state.raf) {
          state.raf = window.requestAnimationFrame(tick);
        }
      };
      const onPageHide = () => {
        window.cancelAnimationFrame(state.raf);
        state.raf = 0;
      };
      stage.addEventListener("click", onStageClick);
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("pagehide", onPageHide);
      cleanupTasks.push(() => {
        window.cancelAnimationFrame(state.raf);
        stage.removeEventListener("click", onStageClick);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("pagehide", onPageHide);
      });
})();
