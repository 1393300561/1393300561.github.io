export const profileIdentity = {
  displayName: "达尼娅",
  handle: "Yuimi-chaya",
  siteName: "达尼娅",
  bio: "达尼娅 的图片与二次元记录站：把谢幕舞台、生日星光与泡沫碎片收进同一本粉色手帖。",
  github: "https://github.com/Yuimi-chaya",
  bilibili: "https://space.bilibili.com/494350222"
} as const;

export const profileStatus = [
  "热熔属性 · 先天型共鸣者 · 音感仪",
  "星炬学院学生 · 西格莉卡的好友",
  "名字藏着“再见”与“生日快乐”两封信"
] as const;

export const profileTech = [
  { key: "unity", name: "Unity3D", note: "游戏逻辑 / 互动实验" },
  { key: "blender", name: "Blender", note: "建模 / 场景 / 小道具" },
  { key: "ue5", name: "UE5", note: "正在学习中" },
  { key: "mmd", name: "MMD 制作", note: "动作 / 镜头 / 舞台感" },
  { key: "astrbot", name: "AstrBot", note: "插件开发 / 部署记录" }
] as const;

export const animeFavorites = [
  { key: "engage-kiss", title: "契约之吻", subtitle: "Engage Kiss" },
  { key: "aobuta", title: "青春猪头少年系列", subtitle: "Rascal Does Not Dream" },
  { key: "mushoku-tensei", title: "无职转生", subtitle: "Mushoku Tensei" },
  { key: "charlotte", title: "夏洛特", subtitle: "Charlotte" },
  { key: "summer-pockets", title: "Summer Pockets", subtitle: "夏日口袋" },
  { key: "eromanga-sensei", title: "埃罗芒阿老师", subtitle: "Eromanga Sensei" },
  { key: "no-game-no-life", title: "游戏人生", subtitle: "No Game No Life" },
  { key: "railgun", title: "某科学的超电磁炮", subtitle: "A Certain Scientific Railgun" }
] as const;

export const xpFavorites = [
  { key: "catgirl", title: "猫娘", subtitle: "catgirl signal" },
  { key: "pink-hair", title: "粉毛", subtitle: "pink hair bias" },
  { key: "yandere", title: "病娇", subtitle: "sweet danger" },
  { key: "heavy-love", title: "重女", subtitle: "heavy love" }
] as const;

export const favoriteGames = [
  { key: "cyberpunk-2077", title: "赛博朋克 2077", subtitle: "Cyberpunk 2077" },
  { key: "the-finals", title: "终极角逐", subtitle: "THE FINALS" },
  { key: "kovaaks", title: "KovaaK's", subtitle: "aim trainer" },
  { key: "aimlabs", title: "Aimlabs", subtitle: "aim routine" }
] as const;

export const currentSignals = [
  { label: "正在学习", text: "UE5 的场景、材质和蓝图，把脑内小房间慢慢搭出来。" },
  { label: "最近在折腾", text: "AstrBot 插件、部署教程、以及能让博客动起来的小机关。" },
  { label: "今日电波", text: "技术可以严谨一点，呈现方式可以更像玩具一点。" }
] as const;

