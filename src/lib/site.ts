export const site = {
  name: "达尼娅",
  title: "达尼娅 | Anime x Code",
  description: "达尼娅 的二次元图片与混合博客：谢幕舞台、生日星光与泡沫碎片。",
  author: "达尼娅",
  keywords: ["达尼娅", "鸣潮", "个人博客", "二次元", "谢幕舞台", "生日", "泡沫星星", "图片", "Astro"],
  nav: [
    { href: "/", label: "HOME", icon: "tabler:home-heart", hint: "front page" },
    { href: "/blog/", label: "BLOG", icon: "tabler:book-2", hint: "notes" },
    { href: "/games/", label: "GAME", icon: "tabler:device-gamepad-2", hint: "playroom" },
    { href: "/projects/", label: "WORKS", icon: "tabler:code", hint: "projects" },
    { href: "/about/", label: "ME", icon: "tabler:user-heart", hint: "profile" }
  ]
};

export const categoryLabel: Record<string, string> = {
  tech: "调律手记",
  anime: "舞台与梦",
  life: "星炬日常"
};
