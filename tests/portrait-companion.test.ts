import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bubblePosition, portraitLayerPlacement, portraitModelContract } from "../src/themes/fuyukawa-kagari/lib/portrait-companion.mjs";
import { isModel3Manifest, resolveModel3Files, yayaLive2dContract } from "../src/themes/fuyukawa-kagari/lib/live2d-model-loader.mjs";

test("portrait speech remains inside the viewport at drag bounds", () => {
  for (const [w, h, size] of [[1440, 900, 144], [390, 844, 94], [320, 240, 72]]) {
    for (const left of [8, (w - size) / 2, w - size - 8]) {
      for (const top of [8, (h - size) / 2, h - size - 8]) {
        const box = { left, top, width: size, height: size };
        const pos = bubblePosition(box, 188, 68, w, h);
        assert.ok(left + pos.left >= 8 && left + pos.left + 188 <= w - 8);
        assert.ok(top + pos.top >= 8 && top + pos.top + 68 <= h - 8);
      }
    }
  }
});

test("home chooses the local illustration before any remote widget loading", () => {
  const read = (file: string) => readFileSync(new URL("../src/themes/fuyukawa-kagari/" + file, import.meta.url), "utf8");
  const layout = read("layouts/BaseLayout.astro");
  const module = read("lib/portrait-companion.mjs");
  const css = read("styles/portrait-companion.css");
  assert.match(layout, /data-companion="portrait"/);
  const init = layout.slice(layout.indexOf("const initLive2dWidget ="), layout.indexOf("const canAutoInitLive2d ="));
  assert.match(init, /if \(portraitMode\) \{[^]*initPortrait\(\);\s*return portraitLoading;\s*\}[^]*loadExternalResource/);
  assert.match(layout, /portrait\?\.destroy\(\)/);
  assert.doesNotMatch(module, /https?:\/\//);
  assert.match(module, /controller\.abort\(\)/);
  assert.match(css, /prefers-reduced-motion: no-preference/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(module, /portrait-floor-anchor/);
  assert.match(css, /portrait-floor-anchor[\s\S]*bottom: 0/);
  assert.doesNotMatch(css, /portrait-breathe[\s\S]*rotate\(-/);
  assert.match(module, /portrait-v2/);
  assert.match(module, /portraitModelContract/);
  for (const path of ["about/daniya/yaya-companion.webp", "about/daniya/yaya-companion-laugh.webp", "profile.webp"]) {
    const bytes = readFileSync(new URL("../public/themes/fuyukawa-kagari/assets/" + path, import.meta.url));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    assert.ok(module.includes(path));
  }
});

test("V2.1 layered preview aligns every expression layer with the manifest and keeps image fallbacks", () => {
  const read = (file: string) => readFileSync(new URL("../src/themes/fuyukawa-kagari/" + file, import.meta.url), "utf8");
  const module = read("lib/portrait-companion.mjs");
  const css = read("styles/portrait-companion.css");
  const manifest = JSON.parse(readFileSync(new URL("../docs/live2d/yaya-live2d-layer-manifest.json", import.meta.url), "utf8"));
  const preview = portraitModelContract.layered;
  const webPreview = manifest.websitePreview;
  const assetRoot = new URL("../public/themes/fuyukawa-kagari/assets/", import.meta.url);
  const assertWebp = (entry: { asset: string; bytes: number; sha256: string }) => {
    const bytes = readFileSync(new URL(entry.asset, assetRoot));
    assert.equal(bytes.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString("ascii"), "WEBP");
    assert.equal(bytes.length, entry.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex").toUpperCase(), entry.sha256);
  };

  assert.equal(portraitModelContract.mode, "portrait-v2");
  assert.equal(preview.mode, "layered-web-preview");
  assert.equal(manifest.currentVersion.name, "V2.1");
  assert.equal(manifest.currentVersion.status, "optimized-expression-layers-wip");
  assert.equal(webPreview.mode, preview.mode);
  assert.equal(webPreview.cubismModel, false);
  assert.deepEqual(preview.canvas, { width: 1312, height: 1199 });
  assert.deepEqual(webPreview.canvas, preview.canvas);
  assert.equal(preview.plate.width, webPreview.base.width);
  assert.equal(preview.plate.height, webPreview.base.height);
  assert.equal(preview.plate.src, webPreview.base.asset);
  assertWebp(webPreview.base);
  assertWebp(webPreview.composite);

  assert.equal(preview.layers.length, 6);
  assert.equal(webPreview.layers.length, preview.layers.length);
  for (const [index, layer] of preview.layers.entries()) {
    const entry = webPreview.layers[index];
    const [x, y, width, height] = layer.bounds;
    assert.equal(layer.src, entry.asset);
    assert.equal(layer.state, entry.state);
    assert.equal(layer.part, entry.part);
    assert.deepEqual(entry.rect, { x, y, width, height });
    assert.deepEqual(manifest.layers.find((candidate: { name: string }) => candidate.name === entry.name).bounds, [x, y, x + width, y + height]);
    assert.equal(
      portraitLayerPlacement(layer.bounds),
      `left:${(x / preview.canvas.width * 100).toFixed(4)}%;top:${(y / preview.canvas.height * 100).toFixed(4)}%;width:${(width / preview.canvas.width * 100).toFixed(4)}%;height:${(height / preview.canvas.height * 100).toFixed(4)}%`
    );
    assertWebp(entry);
  }
  assert.equal(portraitLayerPlacement(preview.layers[0].bounds), "left:20.4268%;top:39.0325%;width:7.2409%;height:5.2544%");

  for (const fallback of webPreview.fallbacks) {
    const bytes = readFileSync(new URL(fallback, assetRoot));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    assert.ok(module.includes(fallback));
  }
  assert.deepEqual(webPreview.fallbacks, [portraitModelContract.neutral, portraitModelContract.laugh, portraitModelContract.fallback]);
  assert.match(module, /root\.dataset\.portraitRender = "layered"/);
  assert.match(module, /root\.dataset\.portraitState = "neutral"/);
  assert.match(module, /setExpression\("laugh"\)/);
  assert.match(module, /setTimeout\(\(\) => setExpression\("neutral"\), 1800\)/);
  assert.match(module, /legacyImage\.src = root\.dataset\.portraitState === "laugh" \? portraitAssets\.laugh : portraitAssets\.neutral/);
  assert.match(module, /legacyImage\.src = portraitAssets\.fallback/);
  assert.match(css, /\.stage-portrait\[data-portrait-state="laugh"\] \.portrait-surface\[data-expression="neutral"\] \{ opacity: 0; \}/);
  assert.match(css, /\.stage-portrait\[data-portrait-state="laugh"\] \.portrait-surface\[data-expression="laugh"\] \{ opacity: 1; \}/);
  assert.match(css, /\[data-portrait-render="layered"\] \.portrait-sheet \{ display: block; \}/);
  assert.match(css, /:not\(\[data-portrait-render="layered"\]\) \.portrait-legacy \{ display: block; \}/);
});

test("V2 keeps a verifiable model3 contract before Cubism assets exist", () => {
  const manifest = {
    FileReferences: {
      Moc: "yaya.moc3",
      Textures: ["texture_00.png"],
      Physics: "yaya.physics3.json"
    }
  };
  assert.equal(isModel3Manifest(manifest), true);
  assert.equal(isModel3Manifest({ FileReferences: { Moc: "x" } }), false);
  assert.deepEqual(resolveModel3Files(manifest, "https://example.test/live2d/yaya/model3.json"), {
    moc: "https://example.test/live2d/yaya/yaya.moc3",
    textures: ["https://example.test/live2d/yaya/texture_00.png"],
    physics: "https://example.test/live2d/yaya/yaya.physics3.json",
    motions: {}
  });
  assert.equal(yayaLive2dContract.fallback, "portrait");
  assert.ok(yayaLive2dContract.parameters.includes("ParamAngleX"));
});
