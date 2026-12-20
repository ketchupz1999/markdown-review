<p align="center"><img src="docs/brand/banner.png" alt="Markdown Review · 本地阅读与批注" width="640"></p>

<p align="center"><a href="README.en.md">English</a> · <a href="https://chromewebstore.google.com/detail/flkpjbddgjpnmfipmkhpphdkejbcbhjd">Chrome 应用商店</a> · <a href="https://github.com/ketchupz1999/markdown-review/releases/latest">下载 ZIP</a> · <a href="docs/PRIVACY.md">隐私说明</a></p>

**Markdown Review**（MD Review）让你在 Chrome 或 Edge 里审阅本地文稿。选中一句话写下意见，读完再挑出要交给 AI 助手修改的部分。扩展不改原文件。

| Markdown · 在原文旁写批注 | HTML · 边演示边批注 |
| --- | --- |
| [![高亮原文与右侧批注卡片](docs/chrome-store/assets/01-reading-1280x800.png)](docs/chrome-store/assets/01-reading-1280x800.png) | [![本地幻灯片、悬浮工具栏和跨页批注](docs/chrome-store/assets/05-html-1280x800.png)](docs/chrome-store/assets/05-html-1280x800.png) |

## 同一份方案，两种审阅方式

**看 Markdown 草稿**　选中「30 天后删除」，点「写批注」，问清楚从哪天算起。点击高亮就能回到对应卡片。多条意见标在同一处时，再点一次就能切换。

**看 HTML 演示稿**　直接用浏览器打开本地 `.html` 或 `.htm`，原来的动画和翻页仍可用。用右下角浮窗点评当前页、选中文字或点选图表。识别到幻灯片后，点击批注页码可跳回对应页，全屏演示时浮窗自动隐藏。

试试[文档草稿](examples/文档管理.md)和[两页演示稿](examples/preview.html)。将 [examples](examples) 目录保存到本地，打开演示稿后用左右方向键翻页。

## 把随想留给自己

在 Markdown 中点「写批注」后切到「随想」，紫色标记只记录自己的想法。想请作者处理时，再点「转为批注」。

![紫色随想和黄色批注分开保存](docs/chrome-store/assets/06-ideas-1280x800.png)

## 只复制这次要改的意见

长批注先显示四行，可展开查看全文和引用。点「复制给 Agent」复制全部待处理批注，或点旁边的箭头逐条勾选。复制内容按原文顺序排列，包含文件路径、引文和完整意见，跳过随想与已解决项。粘贴前请检查路径和引文。

| 展开长批注 | 从三条意见中选两条 |
| --- | --- |
| [![长批注的四行预览与展开入口](docs/chrome-store/assets/07-long-1280x800.png)](docs/chrome-store/assets/07-long-1280x800.png) | [![勾选需要复制的批注](docs/chrome-store/assets/08-selection-1280x800.png)](docs/chrome-store/assets/08-selection-1280x800.png) |

改完可以逐条解决，也可以点「全部解决…」确认。已解决的批注仍能重新打开。

## 安装和使用

适用于桌面版 Chrome 和 Edge 121 及以上版本，界面为简体中文。可从 [Chrome 应用商店](https://chromewebstore.google.com/detail/flkpjbddgjpnmfipmkhpphdkejbcbhjd) 安装，或手动加载。

1. 从 [Releases](https://github.com/ketchupz1999/markdown-review/releases/latest) 下载 `md-preview-*.zip`，解压到固定目录。
2. 打开 `chrome://extensions` 或 `edge://extensions`，开启「开发者模式」，点「加载已解压的扩展程序」，选择包含 `manifest.json` 的目录。更新时替换同一目录的文件，再点「重新加载」。
3. 在扩展「详情」中开启 **允许访问文件网址**，刷新已打开的本地文档。直接打开 Markdown 就能自动预览，直接打开 HTML 就能使用浮窗。

也可以点击猫头鹰图标，手动选择文件或文件夹，无需开启自动预览。阅读器内的 HTML 预览禁用脚本和远程资源。直接在浏览器里打开 HTML 时，页面自己的脚本仍能运行和联网，请只打开可信文件。

## 浏览文件与图表

用 `⌘ / Ctrl + K` 搜索文件名，`⌘ / Ctrl + B` 切换侧栏。「最近事项」按修改时间排序，可设置目录和数量。阅读器支持代码高亮、表格、任务列表、图片缩放、源码查看、自动刷新和恢复阅读位置。

<details>
<summary>查看文件树、大纲、Mermaid 图表和深色主题</summary>

![用文件树切换同一目录的文档](docs/chrome-store/assets/02-files-1280x800.png)
![从大纲跳转到 Mermaid 时序图](docs/chrome-store/assets/03-mermaid-1280x800.png)
![深色主题下的时序图](docs/chrome-store/assets/04-dark-1280x800.png)

</details>

## 隐私与开发

扩展不上传文档，不连接 AI 服务。批注、随想、阅读位置和偏好保存在本机浏览器中。点击复制后，由你决定粘贴到哪里。[隐私说明](docs/PRIVACY.md)

使用 Node.js 22.12+，运行 `npm ci` 和 `npm run package`，在 `dist/` 加载扩展，或从 `release/` 取得 ZIP。

[开发文档](docs/DEVELOPMENT.md) · [更新记录](docs/CHANGELOG.md) · [商店材料](docs/chrome-store/README.md) · [反馈问题](https://github.com/ketchupz1999/markdown-review/issues) · [MITNC-1.0 许可](LICENSE)
