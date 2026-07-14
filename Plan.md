# 聊天记录 / 贴文生成器 —— 实施计划

> 纯前端、可部署于 GitHub Pages 的"所见即所得"社交内容截图生成器。
> 单页应用，无后端；项目可存浏览器 localStorage，可导出/导入 JSON（头像不参与保存）。

---

## 1. 需求理解

| # | 需求 | 解读 |
|---|------|------|
| 0 | 纯前端 SPA | 无任何后端与账号体系。项目数据自动存 localStorage，并支持导出/导入 `.json` 文件。头像以本地图片形式仅存在于当前会话（不写入存档），存档中只保留"头像占位色 + 首字母"降级方案 |
| 1 | 多主题 | 三大类共 7 种主题：**对话流**（微信、QQ、Telegram，含单聊/群聊）、**帖子+回复流**（X/Twitter 推文串、贴吧帖子）、**图文+评论**（小红书、Instagram）。每种主题还原状态栏、导航栏、气泡、时间戳、已读/点赞数等完整信息 |
| 2 | 所见即所得 | 预览画布即编辑画布：所有文字原位 `contentEditable` 编辑；点选消息/楼层后可改元数据（说话人、时间、类型、点赞、回复等） |
| 3 | 角色（Profile）系统 | 项目内可建多个角色（昵称+头像+身份标记），新建消息时直接选择说话人；改角色资料全局生效 |
| 4 | 双端一致 | 桌面端：三栏工作台（角色栏 / 手机画布 / 属性面板）。移动端：全屏画布 + 底部工具条 + 可收折 Bottom Sheet。功能完全一致，仅布局不同 |
| 5 | 输出 | ① 完整长截图（一张 PNG）② 自动分页截图：每页约 9:16 竖屏比例（比例如真实手机截图，但不包含状态栏等），分页以帖子为主，不可以将一个完整的帖子分到上下两张里面。也可以单独对某一两个帖子进行截图输出

> 注：需求中"16:9 宽高比"按手机竖屏截图理解为 **9:16（宽:高）**，即高 ≈ 宽 × 1.78。分页高度将做成可调参数（9:16 / 9:19.5 全面屏 / 自定义）。也可以做成每页输出x个帖子这样的参数设置，不以比例为约束。

---

## 2. 参考项目（已调研）

**聊天类生成器：**
- [Fake-Wechat-message-generator](https://github.com/TommyRoy776/Fake-Wechat-message-generator)（React + html2canvas 的微信消息图生成器，[在线 demo](https://tommyroy776.github.io/Fake-Wechat-message-generator/)）
- [social-media-chat-generator](https://github.com/HaythemLazaar/social-media-chat-generator)、[funnychatgenerator](https://github.com/vittominacori/funnychatgenerator)（WhatsApp 风格）
- [fake-chat](https://github.com/AmirPhenomenal/fake-chat)（React，支持导出）

**推文类生成器：**
- [fake-tweet-generator](https://github.com/shashiirk/fake-tweet-generator)、[goddivor/tweet-generator](https://github.com/goddivor/tweet-generator)、[Pranav-Jadhav09/Fake-Tweet-Generator](https://github.com/Pranav-Jadhav09/Fake-Tweet-Generator)（支持 thread）
- [tweetgen.com](https://www.tweetgen.com/)（交互形态参考：属性表单 + 实时预览 + 回复链）

**小红书 / 图文样式参考：**
- [XiaoShiLiu](https://github.com/ZTMYO/XiaoShiLiu)、[HongShu](https://github.com/Ma-YongJian/HongShu)（高仿小红书 UI，可参考详情页/评论区样式）
- [Auto-Redbook-Skills](https://github.com/comeonzhj/Auto-Redbook-Skills)（3:4 图片卡渲染尺寸参考）

**DOM 截图方案对比：**
- [SnapDOM](https://snapdom.dev/)（[介绍文章](https://dev.to/tinchox5/snapdom-a-modern-and-faster-alternative-to-html2canvas-1m9a)）：SVG foreignObject 方案，快、对现代 CSS（flex/阴影/webfont/伪元素）还原度高
- [html-to-image](https://npm-compare.com/dom-to-image,html-to-image,html2canvas)：同类 SVG 方案，生态成熟，作为备选
- html2canvas：最流行但慢、现代 CSS 兼容性差（[monday.com 工程实践](https://engineering.monday.com/capturing-dom-as-image-is-harder-than-you-think-how-we-solved-it-at-monday-com/)），不采用

**结论：** 参考项目大多只做单一平台、表单式编辑。本项目的差异化：多主题 + 原位编辑 + 角色系统 + 分页截图。

---

## 3. 技术选型

| 层 | 选择 | 理由 |
|----|------|------|
| 框架 | **React 18 + TypeScript + Vite** | 组件化适合多主题渲染器；Vite 构建产物可直接放 GitHub Pages（`base` 配置相对路径） |
| 状态 | **Zustand**（+ `persist` 中间件） | 轻量、无样板代码；persist 直接落 localStorage，undo/redo 用 zundo 或自写历史栈 |
| 样式 | 编辑器 UI 用 **Tailwind CSS**；各主题皮肤用**独立手写 CSS**（CSS Modules） | 主题要像素级还原原平台，手写 CSS 更可控；两者互不污染（主题容器内 CSS reset） |
| 截图 | **@zumer/snapdom** | 快且现代 CSS 还原度高；输出 canvas 后自行裁切分页 |
| 头像/图片 | `<input type=file>` → 压缩后转 Blob URL（会话内）；存档时替换为占位符 | 满足"头像不保存"约束，也避免 localStorage 爆容量 |
| 部署 | GitHub Actions → GitHub Pages | push 即发布；无路由（单页），无需 404 hack |
| 依赖原则 | 不用组件库 | 编辑器 UI 简单，自写可控体积 |

---

## 4. 数据模型

```ts
// 一个"项目" = 一份要生成截图的内容
interface Project {
  id: string
  name: string
  theme: ThemeId           // 'wechat' | 'qq' | 'telegram' | 'x' | 'tieba' | 'xhs' | 'instagram'
  themeConfig: ThemeConfig // 状态栏时间/电量/信号、深浅色、群聊名、导航标题等
  profiles: Profile[]
  content: ChatContent | ThreadContent | GalleryContent  // 按主题类别三选一
  updatedAt: number
}

interface Profile {
  id: string
  name: string
  avatarKey?: string       // 会话内图片仓库的 key；存档不含图片数据
  avatarColor: string      // 降级头像底色（自动生成，可改）
  badge?: string           // 认证/群主/楼主/VIP 等身份标记（各主题自行解释）
  isMe?: boolean           // 聊天主题中"我"（右侧气泡）
}

// —— 对话流（微信/QQ/Telegram）——
interface ChatContent {
  kind: 'chat'
  isGroup: boolean
  items: ChatItem[]
}
type ChatItem =
  | { type: 'message'; id: string; profileId: string; body: MsgBody; status?: 'sent'|'read' }
  | { type: 'time';    id: string; text: string }                  // 时间分隔条
  | { type: 'system';  id: string; text: string }                  // "xx撤回了一条消息"等灰条
type MsgBody =
  | { kind: 'text';  text: string }
  | { kind: 'image'; imageKey: string; ratio: number }
  | { kind: 'voice'; seconds: number }                              // 微信/QQ 语音条
  | { kind: 'redpacket'|'transfer'; note: string; amount?: string } // 微信特色
  // 各主题渲染器只渲染自己支持的 kind，编辑器按主题过滤可插入类型

// —— 帖子+回复流（X / 贴吧）——
interface ThreadContent {
  kind: 'thread'
  main: ThreadPost                 // 主推文/一楼
  replies: ThreadPost[]            // 回复；X 支持一层嵌套引用，贴吧支持楼中楼
}
interface ThreadPost {
  id: string
  profileId: string
  text: string
  imageKeys: string[]
  time: string                     // 自由文本（"3小时前" / "2026-07-14 12:00"）
  stats: { likes?: string; replies?: string; reposts?: string; views?: string; floor?: number }
  children?: ThreadPost[]          // 楼中楼 / 引用回复
}

// —— 图文+评论（小红书 / Instagram）——
interface GalleryContent {
  kind: 'gallery'
  authorId: string
  imageKeys: string[]              // 轮播图（无图时用占位图）
  title?: string                   // 小红书标题
  caption: string                  // 正文
  tags: string[]
  stats: { likes: string; collects?: string; comments: string; shares?: string }
  time: string
  location?: string
  comments: GalleryComment[]       // 含作者赞过/置顶/回复层级
}
```

**设计要点：**
- 三类内容结构共享 Profile 系统；切换同类主题（如微信→Telegram）内容无损迁移，跨类切换提示新建。
- 所有"数字"（点赞数等）存为字符串，允许写 `1.2万`、`3.4K` 等平台风格文本。
- 图片统一进会话级 `imageStore`（Map<key, Blob>）；导出 JSON 时 image 字段仅剩 key + 宽高比，导入后显示占位图，用户可重新上传。

---

## 5. 页面与交互设计

### 5.1 整体布局

**桌面端（≥ 1024px）：三栏工作台**

```
┌────────────────────────────────────────────────────────────┐
│ 顶栏: Logo | 项目名(可改) | 主题切换 ▾ | 导入/导出 | 生成截图 │
├───────────┬────────────────────────────┬───────────────────┤
│ 左栏 260px │       中央画布(滚动)         │   右栏 300px       │
│           │  ┌──────────────────┐      │                   │
│ 角色列表    │  │  手机外框 390px    │      │  属性面板(上下文)   │
│  + 新建角色 │  │  状态栏 9:41 ▂▄▆█ │      │  - 选中消息: 说话人/ │
│           │  │  导航栏  ‹ 群聊(5) │      │    类型/时间/状态    │
│ 全局设置    │  │  ┌─┐ 消息气泡...   │      │  - 选中角色: 昵称/  │
│  深浅色     │  │  └─┘ (原位编辑)    │      │    头像/身份       │
│  状态栏参数 │  │  [+ 在此插入消息]   │      │  - 未选中: 主题设置 │
│           │  └──────────────────┘      │                   │
├───────────┴────────────────────────────┴───────────────────┤
│ 底部快捷条: 以 [角色▾] 身份说： [输入框.......] [发送] [+其他类型▾] │
└────────────────────────────────────────────────────────────┘
```

**移动端（< 1024px）：全屏画布 + 底部工具**

```
┌──────────────────┐
│ 顶栏: ☰ 项目名 [截图] │   ☰ = 抽屉：项目管理/导入导出/主题切换
├──────────────────┤
│                  │
│   画布(占满屏幕)    │   点选消息 → 底部弹出 Bottom Sheet 属性面板
│   原位编辑同桌面    │   (半屏高、可拖动收起，不遮挡正在编辑的消息)
│                  │
├──────────────────┤
│ [角色▾][输入....][发送][＋] │   常驻快捷输入条；＋展开消息类型九宫格
└──────────────────┘
```

两端共用同一套状态与组件，仅容器布局不同（CSS 断点 + 少量条件渲染），保证功能 100% 一致。

### 5.2 核心交互

1. **原位编辑**：气泡/正文/昵称/时间戳等文字均为 `contentEditable`（受控，失焦或回车提交到 store）。占位文案（如"点击编辑"）用 CSS `:empty::before` 实现。
2. **选中态**：单击消息 → 高亮描边 + 浮动小工具条（换人 / 上移下移 / 在上方插入 / 删除）；属性面板同步切换上下文。点空白处取消选中。
3. **插入消息**：底部快捷条选择说话人直接"发送"（最常用路径）；或点消息间隙的"+ 插入"在任意位置插入；类型菜单按当前主题过滤（微信才有红包/转账等）。
4. **角色管理**：左栏（移动端在抽屉）建角色；聊天主题必须恰好一名角色标记为"我"。删除角色时若有其消息，提示转移或一并删除。
5. **重排**：消息支持拖拽排序（桌面 HTML5 DnD，移动端长按拖动），并提供上移/下移按钮兜底。
6. **撤销/重做**：全局历史栈，Ctrl+Z / Ctrl+Shift+Z，工具栏有按钮（移动端可用）。
7. **项目管理**：抽屉/顶栏内可新建、复制、删除、重命名项目；全部自动保存到 localStorage（防抖 500ms）。

### 5.3 各主题还原要点

| 主题 | 关键视觉元素 |
|------|-------------|
| 微信 | #EDEDED 底、绿/白气泡+尖角、群聊显昵称、时间灰条、系统灰条、红包/转账卡片、语音条、iOS 状态栏 + 返回导航"‹ 微信(99+)" |
| QQ | 蓝白气泡（圆角更大）、头像圆形、群等级/头衔徽章、消息气泡带阴影、"对方正在输入…" |
| Telegram | 白/浅蓝气泡、发送时间嵌在气泡右下角+已读双勾、回复引用条、贴纸占位、顶部在线状态 |
| X (Twitter) | 主推文大字号 + 回复线（左侧竖线连接头像）、认证徽章、转推/引用样式、底部统计条（回复/转推/喜欢/浏览）、深浅色 |
| 贴吧 | 楼层号+"只看楼主"、楼主/层主标记、等级徽章、楼中楼灰底缩进、"第 x 页"分页条 |
| 小红书 | 3:4 图轮播+页码点、标题加粗、正文+#话题#（蓝字）、"xx-xx 地点"小字、点赞/收藏/评论栏、评论区含"作者"标签与"作者赞过" |
| Instagram | 方图/4:5 轮播、双语 caption、"View all n comments"、点赞数、时间"3 HOURS AGO" 风格 |

每个主题 = 一个 `ThemeRenderer` 组件目录（渲染器 + 皮肤 CSS + 主题能力声明 `capabilities.ts`，声明支持的消息类型/配置项，编辑器据此生成 UI）。**新增主题不改编辑器核心**。

---

## 6. 截图输出设计

### 6.1 渲染流程

1. 用户点"生成截图" → 弹出导出面板：模式（长图 / 分页）、页高比例（9:16 / 9:19.5 / 自定义）、倍率（2x / 3x）、是否显示外框圆角。
2. 离屏渲染一份**干净副本**（`ExportView`：无选中态、无编辑光标、无"+插入"按钮），固定宽 390 CSS px。
3. 用 snapdom 以 scale=2/3 截取整个副本 → 得到完整长图 canvas → `toBlob('image/png')` 下载。

### 6.2 分页算法（不切断消息）

```
pageInnerHeight = 390 * (16/9) - 状态栏高 - 导航栏高   // CSS px
遍历消息块（每个 ChatItem/楼层渲染后有确定高度，经 getBoundingClientRect 测量）:
  贪心装页：当前页放不下下一块 → 封页，开新页
  单块超过一页高（超长消息）→ 该块独占一页，允许底部裁切并叠加渐隐提示
每页 = 状态栏 + 导航栏 + 该页消息块，逐页离屏渲染后分别截图
输出: 记录-01.png ... 记录-0n.png（多文件依次触发下载；后续可加 zip 打包）
```

- 每页都重绘状态栏/导航栏，模拟"滚动后再截一张"的真实观感。
- 页与页之间可设重叠 0～1 条消息（可选项，模拟真人截图习惯）。
- 图文类（小红书/Ins）通常一页放不下评论区：主图文卡为第一页，评论区按同样算法续页。

### 6.3 已知风险与对策

| 风险 | 对策 |
|------|------|
| snapdom 对某些 CSS 特性还原差 | 主题 CSS 避免 `backdrop-filter`、外链字体用系统字体栈；验收时逐主题对比像素 |
| emoji 渲染 | 使用系统 emoji（截图与页面同源渲染，天然一致） |
| iOS Safari 长 canvas 尺寸上限（约 16.7M 像素） | 长图超限时自动提示改用分页模式；3x 截长图时检测面积并降级 2x |
| 大图内存 | 逐页渲染、逐页释放；导出用 `toBlob` 而非 dataURL |

---

## 7. 项目结构

```
thread-editor/
├─ index.html
├─ vite.config.ts              // base: './'
├─ .github/workflows/deploy.yml
└─ src/
   ├─ app/                     // 布局壳: 顶栏/三栏/抽屉/BottomSheet
   ├─ store/                   // Zustand: project / selection / history / imageStore
   ├─ model/                   // 上述 TS 类型 + JSON schema 校验(导入用)
   ├─ editor/                  // 通用编辑组件: EditableText, 快捷输入条,
   │                           //   属性面板, 角色管理, 拖拽排序, 插入菜单
   ├─ themes/
   │  ├─ registry.ts           // 主题注册表
   │  ├─ wechat/  (Renderer.tsx, skin.css, capabilities.ts)
   │  ├─ qq/  telegram/  x/  tieba/  xhs/  instagram/
   │  └─ shared/               // 状态栏、手机外框、头像组件
   ├─ export/                  // ExportView, 分页测量, snapdom 封装, 下载
   └─ persist/                 // localStorage 读写, JSON 导入导出(含版本号迁移)
```

## 8. 实施里程碑

| 阶段 | 内容 | 验收标准 |
|------|------|---------|
| **M1 骨架 + 微信主题** | Vite 脚手架、store、三栏/移动端布局壳、微信渲染器（文本/时间/系统条）、原位编辑、快捷输入条 | 桌面+手机可编辑一段微信对话，视觉接近真机 |
| **M2 角色 + 持久化** | Profile CRUD、头像上传（会话级）、选中态与属性面板、插入/删除/排序、undo/redo、localStorage 自动存、JSON 导入导出 | 刷新不丢数据；JSON 导出再导入完整还原（除图片） |
| **M3 截图输出** | ExportView、snapdom 长图、分页算法、导出面板 | 长图与分页 PNG 均可下载，消息不被切断 |
| **M4 全部主题** | Telegram → QQ → X → 贴吧 → 小红书 → Instagram（按结构复用度排序），微信补红包/转账/语音/图片消息 | 7 主题均可编辑并导出 |
| **M5 打磨 + 部署** | 移动端手感（BottomSheet、长按拖拽）、深浅色、空态引导、GitHub Actions 部署 | Pages 线上可用，iPhone Safari + 桌面 Chrome 实测通过 |

每个阶段结束跑一次实际导出验证（真实手机宽度下人工比对样式）。

## 9. 明确不做（本期范围外）

- 用户自定义主题/换肤、头像持久化、后端/分享链接、视频导出、多语言 UI（界面先中文）、消息内容 AI 生成。

---

*计划确认后从 M1 开工。*
