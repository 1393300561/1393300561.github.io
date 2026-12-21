import { constants, existsSync } from "node:fs";
import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import { extname, join, parse } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const usage = 'npm run journal:import -- "图片文件夹" 英文短名 "标题" "来源" "标签1,标签2"';

export async function importJournal(root, args) {
  const [folder, slug, title, source, tagList = "插画"] = args;
  if (!folder || !title?.trim() || !source?.trim() || args.length > 5) throw new Error(usage);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug)) {
    throw new Error("短名请使用小写英文字母、数字和中间的短横线。");
  }
  const posts = join(root, "src/content/blog");
  const target = join(root, "public/journal", slug);
  const article = join(posts, slug + ".md");
  if ([target, article, join(posts, slug + ".mdx"), join(posts, slug)].some(file => existsSync(file))) {
    throw new Error("短名已存在，请换一个短名。没有覆盖原有手记或图片。");
  }
  const files = (await readdir(folder, { withFileTypes: true }))
    .filter(item => item.isFile() && /\.(jpe?g|png|webp|avif)$/i.test(item.name))
    .map(item => item.name)
    .sort((left, right) => left.localeCompare(right, "zh-CN", { numeric: true }));
  if (!files.length) throw new Error("文件夹里没有 JPG、PNG、WebP 或 AVIF 图片。");
  const gallery = [];
  const thumbnails = [];
  for (const file of files) {
    const key = String(gallery.length + 1).padStart(2, "0");
    const url = "/journal/" + slug + "/" + key;
    const input = sharp(join(folder, file));
    const metadata = await input.metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(metadata.format) || metadata.pages > 1) {
      throw new Error("请使用静态图片：" + file);
    }
    thumbnails.push(await input.autoOrient().resize(960, 960, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 87 }).toBuffer());
    gallery.push({ src: url + extname(file).toLowerCase(), thumb: url + "-thumb.webp", alt: parse(file).name, source });
  }
  const tags = [...new Set(tagList.split(/[,，]/).map(tag => tag.trim()).filter(Boolean))];
  const date = new Date().toLocaleDateString("sv-SE");
  const fields = { title, description: title + " · " + gallery.length + " 张插画", pubDate: date,
    category: "anime", tags, cover: gallery[0].thumb };
  const yaml = Object.entries(fields).map(([key, value]) => key + ": " + JSON.stringify(value));
  const content = ["---", ...yaml, "gallery:", ...gallery.map(photo => "  - " + JSON.stringify(photo)), "---", "", ""].join("\n");
  await mkdir(join(root, "public/journal"), { recursive: true });
  await mkdir(target);
  for (const [index, photo] of gallery.entries()) {
    await copyFile(join(folder, files[index]), join(root, "public", photo.src), constants.COPYFILE_EXCL);
    await writeFile(join(root, "public", photo.thumb), thumbnails[index], { flag: "wx" });
  }
  await writeFile(article, content, { flag: "wx" });
  return { article, gallery };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === "--help") {
    console.log(usage + "\n按文件名顺序导入。原图会复制到 public，生成的手记会在下次部署时公开。");
  } else {
    try {
      const { article, gallery } = await importJournal(fileURLToPath(new URL("../", import.meta.url)), args);
      console.log("已导入 " + gallery.length + " 张图片，正文写在 " + article + " 的第二条 --- 之后。");
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
