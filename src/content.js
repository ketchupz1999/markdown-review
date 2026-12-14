import { isLocalHTMLURL, isLocalMarkdownURL } from './file-url-policy.js';
import { mountHTMLReview } from './html-review.js';

// 仅接管顶层本地 Markdown；本地 HTML 保留原生渲染并挂一层悬浮批注。
if (window === window.top && isLocalMarkdownURL(location.href)) {
  window.stop();
  chrome.runtime.sendMessage({ type: 'open-local-markdown' }).then((response) => {
    // 替换原 file 页面，避免浏览器后退到原页面后再次被接管。
    if (response?.readerURL?.startsWith(`${chrome.runtime.getURL('reader.html')}?file=`)) location.replace(response.readerURL);
  }).catch(() => {});
} else if (window === window.top && isLocalHTMLURL(location.href)) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountHTMLReview, { once: true });
  } else {
    mountHTMLReview();
  }
}
