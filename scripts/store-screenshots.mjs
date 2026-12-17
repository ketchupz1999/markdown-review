import { chromium, expect } from '@playwright/test';
import { cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const output = path.resolve('docs/chrome-store/assets');
await mkdir(output, { recursive: true }); await mkdir('examples/images', { recursive: true });
await cp('public/icons/128.png', 'examples/images/md-preview.png');
const filenames = ['文档管理.md', 'README.md', 'notes/离线与隐私.md', 'notes/图表与时序.md', 'preview.html', 'styles/preview.css', 'images/md-preview.png'];
const fixtures = await Promise.all(filenames.map(async (name) => ({ name, bytes: (await readFile(`examples/${name}`)).toString('base64') })));
const extension = path.resolve('dist');
const browser = await chromium.launchPersistentContext('', {
  channel: 'chromium', executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  headless: true, locale: 'zh-CN', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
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
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('评审示例', { create: true });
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

  const button = (name, root = page) => root.getByRole('button', { name, exact: true });
  const capture = async (name, target = page) => {
    await target.mouse.move(0, 0);
    await target.evaluate(() => document.fonts.ready);
    await target.screenshot({ path: path.join(output, name + '-1280x800.png'), animations: 'disabled' });
  };
  async function annotate(locator, text, idea = false) {
    await locator.evaluate(el => window.getSelection().selectAllChildren(el));
    await button('写批注').click();
    if (idea) await button('随想').click();
    await page.getByRole('textbox', { name: '批注意见' }).fill(text);
    await button(idea ? '保存随想' : '保存批注').click();
    await button('关闭提示').click();
  }

  // 在真实阅读器里操作中文草稿，使用与 review-ideas 测试相同的选区和按钮。
  await page.getByRole('tab', { name: '文件', exact: true }).click();
  await button('文档管理.md').click();
  await expect(page.locator('article h1')).toHaveText('文件保留期限');
  await page.getByRole('tab', { name: /^大纲/ }).click();
  const paragraphs = page.locator('article p');
  await annotate(paragraphs.nth(1), '30 天从上传算起，还是从最后一次编辑算起？请写清楚。');
  await annotate(page.getByText('第 27 天', { exact: true }), '这里写成「到期前 3 天」，续期后也适用。');
  await expect(button('复制给 Agent (2)')).toBeVisible();
  await capture('01-reading');

  await annotate(paragraphs.nth(2), '下次访谈时问问大家，收到提醒后会直接下载，还是更想再保留一段时间？', true);
  await expect(button('随想 1')).toHaveAttribute('aria-pressed', 'true');
  await capture('06-ideas');
  await annotate(paragraphs.first(),
    '请先说清楚哪些文件有期限。\n例如，只有「临时分享」里的文件到期后会被删除，个人收藏里的文件不受影响。\n建议在开头加一句范围说明，避免读者误以为所有文件都会到期。');
  const topOfDocument = async () => {
    await page.locator('.reading-pane').evaluate(el => { el.scrollTop = 0; });
    await expect(page.locator('article h1')).toBeInViewport({ ratio: 1 });
    for (const card of await page.locator('.review-card').all()) {
      await expect(card).toBeInViewport({ ratio: 1 });
    }
  };
  await topOfDocument();
  await expect(page.getByRole('button', { name: /^展开全文/ })).toBeInViewport({ ratio: 1 });
  await capture('07-long');
  await button('选择批注…').click();
  const dialog = page.getByRole('dialog');
  const boxes = dialog.getByRole('checkbox');
  await expect(boxes).toHaveCount(3);
  await boxes.first().check();
  await boxes.last().check();
  await expect(dialog).toContainText('已选 2 条');
  await topOfDocument();
  await capture('08-selection');
  await button('取消', dialog).click();

  // 02: 文件树与文档浏览
  await page.getByRole('button', { name: '收起批注' }).click();
  await page.getByRole('tab', { name: '文件', exact: true }).click();
  await page.getByRole('button', { name: 'notes', exact: true }).click();
  await expect(page.getByRole('button', { name: '图表与时序.md', exact: true })).toBeVisible();
  await topOfDocument();
  await capture('02-files');

  // 03: Mermaid 图表与大纲
  await page.getByRole('button', { name: '图表与时序.md', exact: true }).click();
  await expect(page.locator('.diagram-canvas svg')).toHaveCount(4, { timeout: 30000 });
  await page.getByRole('tab', { name: /^大纲/ }).click();
  await page.getByRole('button', { name: '文件读取时序', exact: true }).click();
  await capture('03-mermaid');

  // 04: 深色主题
  await page.getByRole('button', { name: '切换深色主题', exact: true }).click();
  await expect.poll(() => page.locator('.diagram-canvas .messageText').first().evaluate((element) => getComputedStyle(element).fill)).toBe('rgb(211, 211, 211)');
  await capture('04-dark');

  // 05: 本地 HTML 原生渲染 + 悬浮批注抽屉
  const htmlPage = await browser.newPage();
  await htmlPage.goto(pathToFileURL(path.resolve('examples/preview.html')).href);
  const host = htmlPage.locator('#md-review-html-host');
  const htmlButton = name => button(name, host);
  async function saveHTML(text) {
    await host.getByRole('textbox', { name: '批注意见' }).fill(text);
    await htmlButton('保存批注').click();
    await expect(host.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(htmlButton('+ 评当前页')).toBeVisible();
  await htmlPage.locator('.active strong').evaluate(el => window.getSelection().selectAllChildren(el));
  await htmlButton('写批注').click();
  await saveHTML('在数字下方标明「从上传当天算起」，让这页可以单独分享。');
  await htmlButton('点选区域').click();
  await htmlPage.getByText('文件到期', { exact: true }).click();
  await saveHTML('这里补一句，到期后还能恢复文件吗？');
  await htmlPage.keyboard.press('ArrowRight');
  await expect(host.locator('.drawer-subbar')).toContainText('第 2 页');
  await htmlButton('+ 评当前页').click();
  await saveHTML('加一张提醒邮件的示例，让读者知道续期入口在哪。');
  await htmlPage.keyboard.press('ArrowLeft');
  await expect(host.locator('.drawer-subbar')).toContainText('第 1 页');
  await expect(htmlButton('复制给 Agent (3)')).toBeVisible();
  await expect(host.locator('.toast')).toBeHidden();
  await capture('05-html', htmlPage);
  await htmlPage.close();

  if (outbound.length) throw new Error('Screenshot rendering attempted an external request.');
  for (const name of ['01-reading', '02-files', '03-mermaid', '04-dark', '05-html', '06-ideas', '07-long', '08-selection']) {
    const file = await readFile(path.join(output, `${name}-1280x800.png`));
    if (file.readUInt32BE(16) !== 1280 || file.readUInt32BE(20) !== 800 || file[25] !== 2) throw new Error(`Unexpected screenshot format: ${name}`);
  }
  console.log('Eight extension screenshots generated: 1280×800, RGB PNG, zero external requests.');
} finally { await browser.close(); }
