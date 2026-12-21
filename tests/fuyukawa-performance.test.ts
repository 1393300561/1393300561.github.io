import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const readSource = (relativePath: string) => readFileSync(
  fileURLToPath(new URL(`../${relativePath}`, import.meta.url)),
  "utf8"
);

const layoutSource = readSource("src/themes/fuyukawa-kagari/layouts/BaseLayout.astro");
const homeSource = readSource("src/themes/fuyukawa-kagari/pages/HomePage.astro");
const homeRainSource = readSource("src/themes/fuyukawa-kagari/lib/home-rain.mjs");

test("Fuyukawa defers external Live2D work to idle or explicit intent", () => {
  assert.match(layoutSource, /const scheduleLive2dWidget =/);
  assert.match(layoutSource, /canAutoInitLive2d/);
  assert.match(layoutSource, /requestIdleCallback\(start, \{ timeout: 3200 \}\)/);
  assert.match(layoutSource, /scheduleLive2dWidget\(\);/);
  assert.match(layoutSource, /live2dToggle\?\.addEventListener\("click"/);
  assert.match(layoutSource, /initLive2dWidget\(\);/);
  assert.match(layoutSource, /const live2dResources = new Map\(\)/);
});

test("Fuyukawa bounds and defers location and weather requests", () => {
  assert.match(homeRainSource, /const scheduleHomeWeather =/);
  assert.match(homeRainSource, /locationCacheTtl = 1000 \* 60 \* 60 \* 12/);
  assert.match(homeRainSource, /fetchWithTimeout\(weatherUrl, \{\}, 4500, signal\)/);
  assert.match(homeRainSource, /requestJsonp\([^]*3500, signal/);
  assert.match(homeRainSource, /performanceProfile === "full" && !constrainedNetwork/);
  assert.match(homeRainSource, /connection\?\.saveData/);
  assert.doesNotMatch(homeRainSource, /getPconlineIpLocation|getTencentNewsIpLocation/);
});

test("Fuyukawa pauses the second-by-second clock while hidden", () => {
  assert.match(homeRainSource, /const scheduleHomeClock =/);
  assert.match(homeRainSource, /document\.visibilityState !== "visible"/);
  assert.match(homeRainSource, /document\.addEventListener\("visibilitychange", handleClockVisibility\)/);
  assert.doesNotMatch(homeRainSource, /setInterval\(updateHomeClock, 1000\)/);
});

test("Fuyukawa bundles the home rain runtime instead of leaving a relative script", () => {
  assert.match(homeSource, /import homeRainHref from "\.\.\/lib\/home-rain\.mjs\?url"/);
  assert.match(homeSource, /<script src=\{homeRainHref\}/);
  assert.match(homeRainSource, /^\(\(\) => \{/);
});
