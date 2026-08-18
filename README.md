# 项目主页 · Modern GitHub Portfolio

一个现代化的个人开源项目展示页，自动从 **GitHub API** 获取并实时同步你的公开仓库。

![Tech](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tech](https://img.shields.io/badge/vanilla-JS-f7df1e)
![License](https://img.shields.io/badge/license-MIT-blue)

## ✨ 特性

- 🌐 **GitHub 实时同步** —— 页面加载时秒级渲染本地缓存，后台静默刷新 GitHub API，失败自动回退
- 🖤 **单色系工业设计** —— 炭黑 + 冷灰，极细边框取代阴影，无渐变、无装饰性动效（参考 Linear / Vercel / Apple）
- 🔲 **非对称布局** —— 项目以列表行呈现，大面积消极留白，克制的 150–250ms 物理微交互
- 🔍 **搜索 / 筛选 / 排序** —— 关键词搜索、语言标签筛选、只看原创、按 Star / Fork / 更新时间 / 名称排序
- 📊 **个人统计** —— 仓库数、总 Stars、Followers、Following 一目了然
- 📱 **完全响应式** —— 桌面、平板、手机自适应，无横向滚动
- ⚡ **零框架依赖** —— 纯 Vite + 原生 JS/CSS，构建产物仅约 27 kB（gzip）

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本（会自动重新抓取 GitHub 数据）
npm run build

# 本地预览构建产物
npm run preview
```

## ⚙️ 配置

数据抓取脚本支持通过环境变量自定义：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `GITHUB_USERNAME` | `xiaoman1221` | 要展示的 GitHub 用户名 |
| `GITHUB_TOKEN` | （空） | GitHub Token，可提高 API 限流额度（60 → 5000 次/小时） |

手动重新抓取数据：

```bash
npm run fetch:data
```

抓取结果写入 `public/data/repos.json`，作为页面首屏的本地缓存数据源。

## 📁 项目结构

```
├── index.html              # 页面骨架（Hero / 项目 / 关于）
├── public/
│   └── data/repos.json     # 构建时生成的 GitHub 数据快照
├── scripts/
│   └── fetch-repos.mjs     # GitHub 数据抓取脚本
└── src/
    ├── main.js             # 应用逻辑（加载、筛选、渲染）
    └── style.css           # 现代化暗色主题样式
```

## 🌍 部署

纯静态站点，构建产物在 `dist/` 目录，可直接部署到：

- **GitHub Pages** / **Vercel** / **Netlify** / **Cloudflare Pages**
- 任意静态文件服务器 / 对象存储

部署后页面仍会尝试实时连接 GitHub API 刷新数据；若因限流失败，会自动使用构建时的缓存数据，不影响展示。

## 📄 许可证

MIT
