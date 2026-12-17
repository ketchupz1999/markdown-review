# Markdown Review 隐私说明 / Privacy policy

更新于 2026-12-17 · Updated 2026-12-17

## 在本机处理和保存的信息

MD Review 只读你打开的本地文件、所在目录列表及支持的本地图片和样式，用于阅读、搜索文件名和检查更新。手动选择文件夹时，引用范围限于所选目录。自动预览和 HTML 悬浮批注需要你开启「允许访问文件网址」。

浏览器在本地保存文件或目录引用、路径、最近事项设置、阅读位置和偏好，以及批注、随想、引文和定位信息。兼容文件导入方式还会在 IndexedDB 中保留所选 Markdown 的副本，以便刷新后恢复。数据使用浏览器的 localStorage 和 IndexedDB，不使用浏览器同步。扩展不修改或删除源文件。

## 联网和剪贴板

扩展没有后端、账号、广告、分析统计或遥测，不上传文档，也不调用 AI 服务。阅读器内的 Markdown 和静态 HTML 预览阻止远程资源及文档脚本。**直接用浏览器打开 HTML 时，原页面仍能运行自己的脚本和发起网络请求。** 悬浮批注不会阻止这些行为。请只直接打开可信页面。

点击 Markdown 外部链接会复制地址。点击「复制给 Agent」会将文件路径、引文或页面位置和待处理意见写入系统剪贴板。Markdown 支持只复制勾选项。随想和已解决项不会复制。扩展不读取剪贴板，请在粘贴到其他服务前检查内容。

## 你的选择

可单独删除批注或随想。「阅读设置 → 关闭并忘记位置」清除保存的阅读位置，不会清空批注。在扩展详情可撤销文件网址权限，也可以撤销目录授权或卸载扩展。向 [GitHub 反馈问题](https://github.com/ketchupz1999/markdown-review/issues) 时请勿附上私人文件或路径。

---

## Local processing and storage

MD Review reads the local file you open, directory listings and supported local images and styles for display, filename search and change detection. Manual folder access confines references to the selected folder. Automatic previews and the native HTML overlay require **Allow access to file URLs**.

The browser stores file or folder references, paths, recent file settings, reading positions, preferences, comments, personal thoughts, quotes and location information in localStorage and IndexedDB. The fallback file input may keep a local Markdown copy in IndexedDB to restore the document after reload. The extension does not use browser sync or modify source files.

## Network and clipboard

The extension has no backend, accounts, ads, analytics or telemetry. It does not upload documents or contact AI services. The reader blocks remote resources and document scripts in Markdown and static HTML previews. **HTML opened directly in your browser can run its own scripts and make network requests.** The floating overlay does not prevent this. Only open trusted pages directly.

Clicking an external Markdown link copies the address. Copy for Agent writes a file path, quotes or page locations and pending feedback to the system clipboard. In Markdown you can select a subset. Personal thoughts and resolved comments are excluded. The extension does not read the clipboard. Check the text before pasting into another service.

## Your controls

Delete comments or thoughts individually. Reading settings → Close and forget location removes the saved location and leaves annotations intact. Revoke file URL access in extension details, revoke folder permissions in browser settings or uninstall the extension. Please keep private documents and paths out of [public issues](https://github.com/ketchupz1999/markdown-review/issues). GitHub, the Chrome Web Store and your browser handle their own services separately.
