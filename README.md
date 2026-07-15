# 贴文生成器

快速编辑并生成 X、Instagram、小红书等平台的帖子，以及微信、QQ、Telegram 等平台的聊天记录，用于虚构创作。

**在线使用：<https://blandalpha.github.io/thread-editor/>**

## 功能

- **7 种平台主题**：微信 / QQ / Telegram（聊天），X / 贴吧（帖子+回复），小红书 / Instagram（图文+评论）
- **所见即所得**：所有文字（包括点赞数、时间等）在画布上原位编辑
- **块式编辑**：每条消息是独立块，左侧握把拖拽排序（支持触屏），选中后可上移/下移/插入/删除
- **角色系统**：为常用说话人建立档案（昵称/头像/身份标记），一处修改全局生效
- **截图输出**：完整长图，或按消息/帖子分页（不切断单条内容），支持 9:16 等比例、按条数分页、单独截取选中消息
- **项目管理**：多项目、自动保存到浏览器、JSON 导出/导入（头像等图片不随存档保存）
- **双端可用**：桌面三栏工作台；移动端全屏画布 + 非模态属性面板，功能完全一致

## 本地开发

```bash
npm install
npm run dev      # 开发服务器
npm run build    # 产物输出到 dist/
```

技术栈：React 18 + TypeScript + Vite + Zustand + Tailwind CSS + shadcn/ui，截图基于 [SnapDOM](https://snapdom.dev/)。纯前端，无任何后端。

## 部署

push 到 `main` 即自动构建并发布到 GitHub Pages（`.github/workflows/deploy.yml`）。
首次需在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
