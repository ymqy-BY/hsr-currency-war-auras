# 部署与本地预览（维护用）

这份说明是给站点维护者看的，不是给普通玩家看的。玩家请看仓库根目录的 `README.md`。

本页是纯静态文件，无构建步骤，也没有后端。不要把临时电脑当成长期公网站点。

## 本地预览

推荐用本地静态服务器，不要直接双击 `index.html`。部分浏览器在 `file://` 下会拦截 `fetch("data/auras.json")`，导致名单无法加载。

```bash
cd hsr-currency-war-auras
python3 -m http.server 8080
```

然后用浏览器打开 <http://127.0.0.1:8080/>。

## 托管到 GitHub Pages / Cloudflare Pages

把包含 `index.html`、`css/`、`js/`、`data/` 的站点根目录上传即可（当前线上仓库已把图标写入 `data/auras.json`，不依赖单独的 `icons/` 目录）。

### GitHub Pages

仓库：[https://github.com/ymqy-BY/hsr-currency-war-auras](https://github.com/ymqy-BY/hsr-currency-war-auras)

1. 打开 [Pages 设置页](https://github.com/ymqy-BY/hsr-currency-war-auras/settings/pages)。
2. Source 选 **Deploy from a branch**，分支选 `main`，文件夹选 `/ (root)`。
3. 保存后等待一两分钟，访问 [https://ymqy-BY.github.io/hsr-currency-war-auras/](https://ymqy-BY.github.io/hsr-currency-war-auras/)。

### Cloudflare Pages

1. 连接该仓库，或在 Cloudflare 控制台直接上传文件夹。
2. 不需要构建命令，输出目录填仓库根目录（能直接看到 `index.html`）。
3. 部署后会得到免费的 `*.pages.dev` 地址。每位访客的点亮进度仍只存在各自的浏览器里。

## 目录说明

```
├── index.html          # 入口页面
├── css/style.css
├── js/app.js
├── data/auras.json     # 82 个光环的名称、效果与图标
├── README.md           # 给玩家看的介绍
└── DEPLOY.md           # 本文件，维护与部署说明
```

进度备份文件示例：

```json
{
  "version": 1,
  "collection": "货币战争-主角光环",
  "completed": ["蚁群效应", "一瞬提拔"],
  "updatedAt": "2026-11-26T00:00:00.000Z"
}
```
