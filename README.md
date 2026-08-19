# 项目主页 · Modern Portfolio

一个现代化的个人项目展示页，项目数据**本地自定义维护**，不依赖任何外部 API，支持**黑夜 / 白天双主题**。

![Tech](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tech](https://img.shields.io/badge/vanilla-JS-f7df1e)
![License](https://img.shields.io/badge/license-MIT-blue)

## ✨ 特性

- 🌓 **黑夜 / 白天双主题** —— 默认跟随系统偏好，可手动切换并记忆选择，无闪烁切换
- 🖼 **本地图片资源** —— GitHub 头像等图片已缓存到本地，页面完全离线可用
- 🖤 **单色系工业设计** —— 炭黑 / 奶白双色板，极细边框取代阴影，无渐变、无装饰性动效
- 🔲 **非对称布局** —— 头像位于文字左侧，项目以列表行呈现，大面积消极留白
- 📝 **自定义项目数据** —— 编辑 `public/data/projects.json` 即可维护展示的项目，无需代码改动
- 🔍 **搜索 / 筛选 / 排序** —— 关键词搜索、语言标签筛选、只看原创、按 Star / 更新时间 / 名称排序
- ⚡ **零框架依赖** —— 纯 Vite + 原生 JS/CSS，构建产物仅约 23 kB（gzip）

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本
npm run build

# 本地预览构建产物
npm run preview
```

## 📝 自定义项目

所有展示内容都在 `public/data/projects.json` 中维护：

```jsonc
{
  "profile": {
    "name": "小满1221",
    "bio": "一句话介绍自己",
    "avatar_url": "/images/avatar.png"   // 本地图片路径
  },
  "stats": { "total_stars": 5 },
  "repos": [
    {
      "name": "项目名",
      "html_url": "https://github.com/你的账号/项目名",
      "description": "项目简介",
      "language": "Go",                  // 用于语言筛选与颜色标识
      "stargazers_count": 2,
      "topics": ["api", "go"],
      "fork": false,
      "pushed_at": "2026-08-16T17:01:31Z"
    }
  ]
}
```

### 更新头像

将头像图片放到 `public/images/` 目录（如 `avatar.png`），然后在
`projects.json` 的 `profile.avatar_url` 中填写对应路径即可。

## 📁 项目结构

```
├── index.html              # 页面骨架（Hero / 项目 / 关于 / 主题切换）
├── public/
│   ├── images/avatar.png   # 本地缓存的头像
│   └── data/projects.json  # 自定义项目数据（唯一需要维护的文件）
└── src/
    ├── main.js             # 应用逻辑（加载、筛选、渲染、主题切换）
    └── style.css           # 双主题工业级样式
```

## 🌍 部署

纯静态站点，构建产物在 `dist/` 目录，可直接部署到：

- **GitHub Pages** / **Vercel** / **Netlify** / **Cloudflare Pages**
- 任意静态文件服务器 / 对象存储

## 📄 许可证

MIT
