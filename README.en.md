<p align="center"><img src="docs/brand/banner.png" alt="Markdown Review · Annotate local files" width="640"></p>

<p align="center"><a href="README.md">简体中文</a> · <a href="https://chromewebstore.google.com/detail/flkpjbddgjpnmfipmkhpphdkejbcbhjd">Chrome Web Store</a> · <a href="https://github.com/ketchupz1999/markdown-review/releases/latest">Download ZIP</a> · <a href="docs/PRIVACY.md">Privacy</a></p>

**Markdown Review** (MD Review) lets you review local drafts and slide decks in Chrome or Edge. Mark a passage, write a comment and choose which edits to paste into your AI assistant. The extension leaves source files untouched.

| Markdown margin comments | Floating review on a local HTML deck |
| --- | --- |
| [![Highlighted text and margin cards](docs/chrome-store/assets/01-reading-1280x800.png)](docs/chrome-store/assets/01-reading-1280x800.png) | [![Slide navigation and floating review drawer](docs/chrome-store/assets/05-html-1280x800.png)](docs/chrome-store/assets/05-html-1280x800.png) |

## Review a draft and its slides

**Markdown** — Select “deleted after 30 days” and ask when the clock starts. Click a highlight to find its card, or click again to cycle through overlapping comments.

**HTML** — Open a local `.html` or `.htm` file directly in your browser. Animations and slide controls keep working. Comment on selected text, a chart or the current page using the floating toolbar. On supported decks, click a page number to return to that slide. The overlay hides in fullscreen.

Save the [examples folder](examples) locally and try the [draft](examples/文档管理.md) and [two-slide deck](examples/preview.html). Use the left and right arrow keys to turn pages.

## Keep thoughts separate

In Markdown, select text, click 写批注 and choose 随想 to leave a purple personal note. Convert it to a comment with 转为批注 when you want someone to act on it.

![Personal thoughts in purple and comments in yellow](docs/chrome-store/assets/06-ideas-1280x800.png)

## Choose what to copy

Long comments show four lines. Expand the comment or quote to read it in full. Click 复制给 Agent to copy all pending comments or use the adjacent arrow to select a subset. The text includes the file path, quotes and full comments in document order. Thoughts and resolved comments stay out. Check the path and quotes before pasting.

| Expand a long comment | Choose two of three comments |
| --- | --- |
| [![Four-line preview](docs/chrome-store/assets/07-long-1280x800.png)](docs/chrome-store/assets/07-long-1280x800.png) | [![Select comments to copy](docs/chrome-store/assets/08-selection-1280x800.png)](docs/chrome-store/assets/08-selection-1280x800.png) |

Resolve comments individually or confirm 全部解决… to resolve all pending comments. You can reopen them later.

## Install

Desktop Chrome and Edge 121+ are supported. The interface is in Simplified Chinese. Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/flkpjbddgjpnmfipmkhpphdkejbcbhjd) or load an unpacked build.

1. Download `md-preview-*.zip` from [Releases](https://github.com/ketchupz1999/markdown-review/releases/latest) and extract it to a permanent folder.
2. Open `chrome://extensions` or `edge://extensions`, enable Developer mode, click **Load unpacked** and select the folder containing `manifest.json`. To update, replace the files in that folder and reload the extension.
3. Enable **Allow access to file URLs** in extension details and refresh open files. Open local Markdown for automatic preview or HTML for the floating toolbar.

You can also click the owl and choose files or folders without automatic preview. HTML previews inside the reader block scripts and remote resources. Only open trusted HTML directly in the browser, where page scripts can run and make network requests.

## Browse files and diagrams

Use `⌘ / Ctrl + K` to search filenames and `⌘ / Ctrl + B` to toggle the sidebar. Recent files are sorted by modification time, with a configurable folder and limit. The reader supports syntax highlighting, tables, tasks, image zoom, source view, automatic refresh and reading position recovery.

<details>
<summary>File tree, outline, Mermaid diagrams and dark theme</summary>

![File tree](docs/chrome-store/assets/02-files-1280x800.png)
![Outline and Mermaid diagram](docs/chrome-store/assets/03-mermaid-1280x800.png)
![Dark theme](docs/chrome-store/assets/04-dark-1280x800.png)

</details>

## Privacy and development

The extension keeps comments, thoughts, reading positions and preferences in your local browser profile. It does not upload documents or contact AI services. You decide where to paste the copied text. [Privacy policy](docs/PRIVACY.md)

With Node.js 22.12+, run `npm ci` and `npm run package`. Load `dist/` for development or find the ZIP in `release/`.

[Development](docs/DEVELOPMENT.md) · [Changelog](docs/CHANGELOG.md) · [Store materials](docs/chrome-store/README.md) · [Issues](https://github.com/ketchupz1999/markdown-review/issues) · [MITNC-1.0 license](LICENSE)
