import { chromium, expect } from '@playwright/test';
import { cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const output = path.resolve('docs/chrome-store/assets');
await mkdir(output, { recursive: true }); await mkdir('examples/images', { recursive: true });
await cp('public/icons/128.png', 'examples/images/md-preview.png');
const filenames = ['README.md', 'notes/离线与隐私.md', 'notes/图表与时序.md', 'preview.html', 'styles/preview.css', 'images/md-preview.png'];
const fixtures = await Promise.all(filenames.map(async (name) => ({ name, bytes: (await readFile(`examples/${name}`)).toString('base64') })));
const extension = path.resolve('dist');
const browser = await chromium.launchPersistentContext('', {
  channel: 'chromium', executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  headless: true, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
});
const outbound = [];
await browser.route(/^https?:\/\//, async (route) => { outbound.push(route.request().url()); await route.abort(); });
try {
  const worker = browser.serviceWorkers()[0] || await browser.waitForEvent('serviceworker');
  const extId = new URL(worker.url()).host;

  // 开启本地文件权限以拍摄原生 HTML 悬浮批注截图
  const settings = await browser.newPage();
  await settings.goto(`chrome://extensions/?id=${extId}`);
  const devMode = settings.locator('extensions-toolbar #devMode');
  await devMode.waitFor();
  if (await devMode.getAttribute('aria-pressed') !== 'true') await devMode.click();
  const fileToggle = settings.locator('extensions-detail-view #allow-on-file-urls cr-toggle');
  await fileToggle.waitFor();
  if (await fileToggle.getAttribute('aria-pressed') !== 'true') await fileToggle.click();
  await expect(fileToggle).toHaveAttribute('aria-pressed', 'true');
  await settings.close();

  const page = await browser.newPage();
  await page.goto(new URL('reader.html', worker.url()).href);
  await expect(page.locator('article h1')).toHaveText('开始阅读本地 Markdown');
  // 仅为演示截图准备隔离的本地文件句柄，不访问用户文档或引入产品测试入口。
  await page.evaluate(async (files) => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('MD Preview Examples', { create: true });
    for (const { name, bytes } of files) {
      const parts = name.split('/'); let directory = root;
      for (const part of parts.slice(0, -1)) directory = await directory.getDirectoryHandle(part, { create: true });
      const handle = await directory.getFileHandle(parts.at(-1), { create: true });
      const stream = await handle.createWritable();
      await stream.write(Uint8Array.from(atob(bytes), (character) => character.charCodeAt(0))); await stream.close();
    }
    window.showDirectoryPicker = async () => root;
  }, fixtures);
  await page.getByRole('button', { name: '打开文件夹', exact: true }).click();
  await expect(page.locator('article h1')).toHaveText('Markdown 示例');

  // 01: Markdown 阅读 + 页边批注与「复制给 Agent」
  await page.evaluate(() => {
    const p = document.querySelector('article p');
    if (!p) return;
    const range = document.createRange();
    range.selectNodeContents(p);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });
  await page.getByRole('button', { name: '写批注', exact: true }).click();
  await page.getByRole('textbox', { name: '批注意见' }).fill('这一段开头可以再精简一句，突出纯本地离线和一键复制给 AI Agent 的特点。');
  await page.getByRole('button', { name: '保存批注', exact: true }).click();
  await expect(page.getByRole('button', { name: '复制给 Agent (1)' })).toBeVisible();
  await page.screenshot({ path: path.join(output, '01-reading-1280x800.png'), animations: 'disabled' });

  // 02: 文件树与文档浏览
  await page.getByRole('button', { name: '收起批注' }).click();
  await page.getByRole('tab', { name: '文件', exact: true }).click();
  await page.getByRole('button', { name: 'notes', exact: true }).click();
  await expect(page.getByRole('button', { name: '图表与时序.md', exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(output, '02-files-1280x800.png'), animations: 'disabled' });

  // 03: Mermaid 图表与大纲
  await page.getByRole('button', { name: '图表与时序.md', exact: true }).click();
  await expect(page.locator('.diagram-canvas svg')).toHaveCount(4, { timeout: 30000 });
  await page.getByRole('tab', { name: /^大纲/ }).click();
  await page.getByRole('button', { name: '文件读取时序', exact: true }).click();
  await page.screenshot({ path: path.join(output, '03-mermaid-1280x800.png'), animations: 'disabled' });

  // 04: 深色主题
  await page.getByRole('button', { name: '切换深色主题', exact: true }).click();
  await expect.poll(() => page.locator('.diagram-canvas .messageText').first().evaluate((element) => getComputedStyle(element).fill)).toBe('rgb(211, 211, 211)');
  await page.screenshot({ path: path.join(output, '04-dark-1280x800.png'), animations: 'disabled' });

  // 05: 本地 HTML 原生渲染 + 悬浮批注抽屉
  const htmlPage = await browser.newPage();
  await htmlPage.goto(pathToFileURL(path.resolve('examples/preview.html')).href);
  const host = htmlPage.locator('#md-review-html-host');
  await expect(host.getByRole('button', { name: '+ 评本页' })).toBeVisible();
  await htmlPage.evaluate(() => {
    const h1 = document.querySelector('h1');
    if (!h1) return;
    const range = document.createRange();
    range.selectNodeContents(h1);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });
  await host.getByRole('button', { name: '写批注', exact: true }).click();
  await host.getByRole('textbox', { name: '批注意见' }).fill('主标题留白刚好，可以把下方按钮改成更醒目的朱红色。');
  await host.getByRole('button', { name: '保存批注', exact: true }).click();
  await expect(host.getByRole('button', { name: '复制给 Agent (1)' })).toBeVisible();
  await htmlPage.screenshot({ path: path.join(output, '05-html-1280x800.png'), animations: 'disabled' });
  await htmlPage.close();

  if (outbound.length) throw new Error('Screenshot rendering attempted an external request.');
  for (const name of ['01-reading', '02-files', '03-mermaid', '04-dark', '05-html']) {
    const file = await readFile(path.join(output, `${name}-1280x800.png`));
    if (file.readUInt32BE(16) !== 1280 || file.readUInt32BE(20) !== 800 || file[25] !== 2) throw new Error(`Unexpected screenshot format: ${name}`);
  }
  console.log('Five Chrome Web Store screenshots generated: 1280×800, RGB PNG, zero external requests.');
} finally { await browser.close(); }
