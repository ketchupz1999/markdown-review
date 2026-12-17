# Reviewer guide

## Single purpose

Provide offline, read-only local document preview and review annotation for local Markdown and HTML files (`file:///*`). The outline, local file explorer, Mermaid diagrams, margin review notes, and floating review overlay on local HTML pages all serve this single purpose: reading and annotating local documents on-device.

## File access

The extension uses `file:///*` because users can open local Markdown or HTML documents from any local folder. It reads the opened file, its surrounding directory listing, and supported local document references. Chrome separately requires the user to enable **Allow access to file URLs**. The extension requests no HTTP/HTTPS host access. A local HTML page opened directly in the browser may load its own remote resources.

The content script replaces only top-level local Markdown pages (`reader.html`) and mounts an isolated Shadow DOM review overlay on top-level local HTML pages without modifying the underlying file. The service worker validates the browser-supplied sender URL, frame, and extension ID on every message. Review comments, thoughts and selected quotes are stored strictly locally in the extension's browser storage (localStorage / IndexedDB). The web-accessible `reader.html` is a navigation entry for local pages and exposes no file-reading API to websites.

Manual folder selection uses read-only File System Access handles. References in this mode are confined to the selected root. Source files are never edited or deleted.

## Remote code

No remotely hosted code is used. Markdown-it, Highlight.js, Mermaid, DOMPurify, and Preact are bundled in the extension. Diagram modules load from the extension package. There is no CDN, eval-based code loader, remote configuration, analytics SDK, or backend.

## Data handling

| Dashboard category | Scope |
| --- | --- |
| Website content | Opened local text, images, supported styles, selections, comments and personal thoughts for review |
| User activity | Local reading position used to resume reading |
| Web history | The most recent local file URL/reference used to reopen a document |

All processing and storage stay on the user's device. The extension does not query Chrome's browsing-history database, track visits to remote sites, use Chrome sync storage, or transmit data to the developer or third parties. It does not sell data, use it for unrelated purposes, or use it for creditworthiness or lending.

These categories describe the extension's local document-reading functions under the dashboard definitions. Local-only handling still requires disclosure under [Google's User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq). The user-facing policy is [PRIVACY.md](../PRIVACY.md).

## Test instructions

No login, payment, server, or credentials are needed. The interface is in Simplified Chinese: 大纲 means Outline, 文件 means Files, 源码 means Source, and 刷新 means Refresh.

On first installation, the setup guide opens automatically. “去开启自动预览” opens this extension's settings, where the user enables **Allow access to file URLs**. The guide rechecks access when the user returns; “我已开启，重新检测” checks it manually. “选择文件” and “选择文件夹” open local pickers without requiring automatic-preview permission. Routine extension updates do not open the guide.

1. Install the extension, open its Details, and enable **Allow access to file URLs**.
2. Save the Markdown below as a local `.md` file and open its file URL in Chrome.
3. Check the formatted document. Use 大纲 for the outline and 文件 to browse sibling files and search filenames.
4. Enlarge the Mermaid diagram, switch themes, and toggle Source view.
5. Change browser zoom to 80%, 50%, or 25%. The reader continues to fill the available width. Wide tables scroll within their own region.
6. Edit and save the local file. A visible reader tab detects changes automatically; Refresh also updates the directory.
7. The remote image stays unloaded. Clicking the external link copies its address without opening the website.

````markdown
# MD Review example

## Markdown

- [x] Read a local document
- [ ] Add another note

| File | Purpose |
| --- | --- |
| README.md | Project notes |

```javascript
const preview = { local: true, readOnly: true };
```

## Mermaid

```mermaid
sequenceDiagram
  User->>Browser: Open README.md
  Browser->>MDReview: Show preview
  MDReview-->>User: Outline and document
```

![Remote image is blocked](https://example.com/remote-image.png)
[External link only copies the address](https://example.com/)
````

Select text and click 写批注 to add a comment. Choose 随想 for a personal thought. Use the arrow next to 复制给 Agent to select pending comments. Verify that personal thoughts and resolved items are excluded. Copying writes to the clipboard only and never calls an AI service.

HTML previews inside the reader are static and sandboxed. Scripts, forms, navigation and remote resources are disabled. The extension ZIP does not include examples. To test native HTML review, download the [repository examples](https://github.com/ketchupz1999/markdown-review/tree/main/examples), keeping the adjacent `styles/` and `images/` folders alongside `preview.html`. Open `preview.html` directly from disk in Chrome. Use the floating toolbar to comment on a slide or region. Press the right arrow to advance and click the first comment’s page number to return. The browser runs the local page’s own scripts in this mode.
