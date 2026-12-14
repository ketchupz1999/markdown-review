import { Resvg } from '@resvg/resvg-js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const avatar = await readFile(new URL('../docs/brand/icon-512.png', import.meta.url));
const dataURI = `data:image/png;base64,${avatar.toString('base64')}`;
const directory = new URL('../public/icons/', import.meta.url);
await mkdir(directory, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  // 128px 商店图标保留轻度圆角和适度留白；16/32px 工具栏小图标铺满以保证轮廓清晰。
  const pad = size === 128 ? 6 : 0;
  const inner = 128 - pad * 2;
  const radius = size <= 32 ? 22 : 24;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><clipPath id="r"><rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="${radius}" ry="${radius}"/></clipPath></defs><image href="${dataURI}" x="${pad}" y="${pad}" width="${inner}" height="${inner}" preserveAspectRatio="xMidYMid slice" clip-path="url(#r)"/></svg>`;
  const result = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render();
  await writeFile(new URL(`${size}.png`, directory), result.asPng());
}
