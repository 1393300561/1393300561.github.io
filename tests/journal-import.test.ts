import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { importJournal } from "../scripts/import-journal.mjs";

test("journal import orders images, preserves originals and never replaces a post", async context => {
  const root = await mkdtemp(join(tmpdir(), "journal-test-"));
  context.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }));
  await mkdir(join(root, "src/content/blog"), { recursive: true });
  const input = join(root, "images");
  await mkdir(input);
  const args = [input, "blue-sky", "晴空：#1", "自制", "天空，练习,天空"];
  await assert.rejects(importJournal(root, args), /没有 JPG/);
  await assert.rejects(importJournal(root, [input, "../test", "标题", "来源"]), /短名/);
  const original = await sharp({ create: { width: 1200, height: 600, channels: 3, background: "blue" } }).png().toBuffer();
  await writeFile(join(input, "10.png"), original);
  await writeFile(join(input, "2.png"), original);
  await writeFile(join(input, "1.png"), "broken");
  await assert.rejects(importJournal(root, args));
  await writeFile(join(input, "1.png"), original);
  const { article, gallery } = await importJournal(root, args);
  assert.deepEqual(gallery.map(photo => photo.alt), ["1", "2", "10"]);
  const markdown = await readFile(article, "utf8");
  assert.ok(markdown.includes('tags: ["天空","练习"]'));
  assert.ok(markdown.includes('cover: "/journal/blue-sky/01-thumb.webp"'));
  assert.deepEqual(await readFile(join(root, "public", gallery[1].src)), original);
  const thumb = await sharp(await readFile(join(root, "public", gallery[1].thumb))).metadata();
  assert.deepEqual([thumb.width, thumb.height], [960, 480]);
  await assert.rejects(importJournal(root, args), /短名已存在/);
  assert.equal(await readFile(article, "utf8"), markdown);
});

test("journal desktop sidebar keeps sticky scrolling without breaking viewer scroll lock", async () => {
  const css = await readFile(new URL("../src/themes/fuyukawa-kagari/styles/journal.css", import.meta.url), "utf8");
  assert.match(
    css,
    /html:has\(body\[data-fuyukawa\] \.manga-archive\):not\(\.is-notice-open\):not\(:has\(\.journal-viewer\[open\]\)\),\s*body\[data-fuyukawa\]:has\(\.manga-archive\):not\(\.is-notice-open\)\s*\{\s*overflow-x:\s*clip;\s*\}/
  );
  assert.match(
    css,
    /body\[data-fuyukawa\] \.manga-archive \.archive-spine\s*\{\s*position:\s*sticky;\s*top:\s*106px;[^}]*\}/
  );
  assert.match(
    css,
    /@media\s*\(max-width:\s*760px\)\s*\{[\s\S]*?body\[data-fuyukawa\] \.manga-archive \.archive-spine\s*\{\s*position:\s*static;/
  );
});
