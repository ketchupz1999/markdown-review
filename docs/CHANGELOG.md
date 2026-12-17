# Changelog

## 1.1.0

- Markdown 批注跟随原文。点击高亮就能找到对应卡片，长批注和长引文可展开阅读。
- 新增「随想」，可以和批注互相转换。复制给 Agent 时，可勾选部分待处理批注，随想和已解决项不会复制。
- 支持一次解决全部待处理批注。删除或批量解决前会先确认。
- 在浏览器里直接打开本地 HTML 演示稿，保留翻页和交互，可给文字、区域或当前页写批注。

下载下方的 `md-preview-1.1.0.zip`，解压后在扩展管理页选择「加载已解压的扩展程序」。在扩展详情中开启「允许访问文件网址」即可自动预览。

## 1.0.5

- Added anchored Markdown review cards with edit, delete, resolve and reopen actions. Copy open comments as a document revision prompt.
- Added configurable recent-file directory and result limit. Settings persist in the local browser profile.
- Added fit-to-window, zoom and original-size controls for individual images.


## 1.0.2

- Uses the store title **MD Preview — Local Markdown Reader** while retaining the short MD Preview name in the reader.

- Opens a setup guide on first installation, with visible file-access status and the exact Chrome permission switch.
- Detects permission changes when returning to the reader and offers file/folder selection without enabling automatic preview.
- Opens local Markdown in a separate reader tab from the toolbar, including pages opened before automatic preview was available.
- Keeps routine updates and document reading free of setup interruptions.

## 1.0.0

Initial release of MD Preview.

- Automatic local Markdown preview with an outline, file explorer, and filename search.
- Markdown tables, task lists, syntax highlighting, and offline Mermaid diagrams.
- Full-width reading, responsive tables, and enlarged diagram previews.
- Static HTML previews with local styles and images, plus CSS color swatches.
- Light and dark themes, source view, text-size settings, automatic refresh, and reading-position recovery.
- Read-only file access, bundled rendering libraries, and local data storage without uploads or telemetry.
