import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const KATEX_DIST_DIR = path.join(ROOT_DIR, 'node_modules', 'katex', 'dist');
const USER_FONTS_DIR = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts');

const LOCAL_FONT_WHITELIST = {
  'GoogleSansFlex-VariableFont_ROND,opsz,slnt,wdth,wght.ttf':
    path.join(USER_FONTS_DIR, 'GoogleSansFlex-VariableFont_ROND,opsz,slnt,wdth,wght.ttf'),
  'NotoSansSC-VariableFont_wght.ttf':
    path.join(USER_FONTS_DIR, 'NotoSansSC-VariableFont_wght.ttf'),
};

function parsePort() {
  const idx = process.argv.indexOf('--port');
  if (idx !== -1 && process.argv[idx + 1]) {
    const p = Number(process.argv[idx + 1]);
    if (Number.isInteger(p) && p > 0 && p < 65536) return p;
  }
  if (process.env.PORT) {
    const p = Number(process.env.PORT);
    if (Number.isInteger(p) && p > 0 && p < 65536) return p;
  }
  return fs.existsSync(path.join(DIST_DIR, 'index.html')) ? 5178 : 5179;
}

const PORT = parsePort();
const HOST = '127.0.0.1';

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH ? { path: process.env.CHROME_PATH, name: 'Custom' } : null,
  { path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', name: 'Chrome' },
  { path: 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', name: 'Chrome' },
  { path: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', name: 'Edge' },
  { path: 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', name: 'Edge' },
].filter(Boolean);

function findBrowser() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (candidate.path && fs.existsSync(candidate.path)) {
      return candidate;
    }
  }
  return null;
}

const browserInfo = findBrowser();
let browserPromise = null;

async function getBrowser() {
  if (!browserInfo) {
    throw new Error('未检测到本地 Chrome 或 Edge 浏览器');
  }
  if (browserPromise) {
    try {
      const existing = await browserPromise;
      if (existing.connected) return existing;
    } catch {
      browserPromise = null;
    }
  }
  browserPromise = puppeteer.launch({
    executablePath: browserInfo.path,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu-sandbox',
      '--font-render-hinting=none',
    ],
  });
  const browser = await browserPromise;
  browser.on('disconnected', () => {
    browserPromise = null;
  });
  return browser;
}

const renderStore = new Map();

function storeRenderHtml(html) {
  const token = crypto.randomBytes(12).toString('hex');
  renderStore.set(token, { html, createdAt: Date.now() });
  const cutoff = Date.now() - 120_000;
  for (const [k, v] of renderStore.entries()) {
    if (v.createdAt < cutoff) renderStore.delete(k);
  }
  return token;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, limitBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        req.destroy();
        reject(new Error('请求体积过大'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('无效的 JSON 请求体'));
      }
    });
    req.on('error', reject);
  });
}

function safeJoin(baseDir, urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const normalized = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(baseDir, normalized);
  if (!full.startsWith(baseDir)) return null;
  return full;
}

function serveStaticFile(res, filePath, maxAge = 3600) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  const stat = fs.statSync(filePath);
  if (stat.isDirectory()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : `public, max-age=${maxAge}`,
  });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilename(name) {
  const base = String(name || 'document')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return base || 'document';
}

const PAPER_DIMS = {
  A4: { width: '210mm', height: '297mm', pxWidth: 794 },
  B5: { width: '176mm', height: '250mm', pxWidth: 665 },
  Letter: { width: '215.9mm', height: '279.4mm', pxWidth: 816 },
};

const MARGIN_PRESETS = {
  compact: { top: 14, right: 14, bottom: 15, left: 14 },
  normal: { top: 20, right: 18, bottom: 20, left: 18 },
  generous: { top: 26, right: 24, bottom: 26, left: 24 },
};

function resolveLayoutMode(raw) {
  if (raw === 'mobile-paged' || raw === 'mobile-long') return raw;
  return 'desktop';
}

function buildStandaloneHtml(payload, options = {}) {
  const {
    html = '',
    baseCss = '',
    themeCss = '',
    customCss = '',
    title = 'Marquedipity 文档',
    themeId = 'academic-paper',
    typeSystem: rawTypeSystem,
    paperTone: rawPaperTone,
    colorVars = {},
    paperBg = '#FFFFFF',
    headerInk = '#6B7280',
    headerRule = '#D1D5DB',
    headerFont = `'Noto Sans SC', 'Microsoft YaHei', sans-serif`,
    pageSettings = {},
  } = payload;

  const layoutMode = resolveLayoutMode(pageSettings.layoutMode);
  const isMobile = layoutMode !== 'desktop';
  const isContinuous = Boolean(options.continuous) || layoutMode === 'mobile-long';
  const paperKey = PAPER_DIMS[pageSettings.paperSize] ? pageSettings.paperSize : 'A4';
  const paper = PAPER_DIMS[paperKey];
  const margin = isMobile
    ? { top: 11, right: 9, bottom: 12, left: 9 }
    : (MARGIN_PRESETS[pageSettings.marginPreset] || MARGIN_PRESETS.normal);

  const inkSaver = Boolean(pageSettings.inkSaver);
  const resolvedBg = inkSaver ? '#FFFFFF' : (paperBg || '#FFFFFF');
  const fontScale = Math.min(1.3, Math.max(0.8, Number(pageSettings.fontScale) || 1));
  const showHeaderFooter = pageSettings.showHeaderFooter !== false;
  const showTitleHeader = pageSettings.showTitleHeader !== false;

  const fontPreset = typeof pageSettings.fontPreset === 'string' ? pageSettings.fontPreset : 'theme';
  const typeSystem =
    rawTypeSystem === 'sans' || rawTypeSystem === 'serif'
      ? rawTypeSystem
      : fontPreset === 'google-flex' || fontPreset === 'noto-sans-vf'
        ? 'sans'
        : fontPreset === 'noto-serif' || fontPreset === 'kai-song'
          ? 'serif'
          : themeId === 'google-flex' || themeId === 'executive-brief'
            ? 'sans'
            : 'serif';
  const headingWeight = Number.isFinite(Number(pageSettings.headingWeight)) && pageSettings.headingWeight !== null
    ? Math.min(900, Math.max(100, Math.round(Number(pageSettings.headingWeight))))
    : null;
  const bodyWeight = Number.isFinite(Number(pageSettings.bodyWeight)) && pageSettings.bodyWeight !== null
    ? Math.min(900, Math.max(100, Math.round(Number(pageSettings.bodyWeight))))
    : null;
  const fontRound = Math.min(100, Math.max(0, Math.round(Number(pageSettings.fontRound) || 0)));
  const strongWeight = bodyWeight !== null ? Math.min(900, bodyWeight + 220) : 600;

  const paperTone = rawPaperTone === 'dark' ? 'dark' : 'light';
  const safeColorVars =
    colorVars && typeof colorVars === 'object'
      ? Object.entries(colorVars)
          .filter(
            ([k, v]) =>
              /^--[a-z-]+$/.test(k) &&
              typeof v === 'string' &&
              !/[;{}"<>]/.test(v),
          )
          .map(([k, v]) => `${k}: ${v}`)
      : [];

  const inlineVars = [
    `--font-round: ${fontRound}`,
    headingWeight !== null ? `--heading-weight: ${headingWeight}` : '',
    bodyWeight !== null ? `--body-weight: ${bodyWeight}` : '',
    bodyWeight !== null ? `--strong-weight: ${strongWeight}` : '',
    ...safeColorVars,
  ].filter(Boolean).join('; ');

  const dataAttrs = [
    `data-theme="${escapeHtml(themeId)}"`,
    `data-type-system="${escapeHtml(typeSystem)}"`,
    `data-paper-tone="${paperTone}"`,
    `data-layout="${isMobile ? 'mobile' : 'desktop'}"`,
    `data-print="true"`,
    `data-font-preset="${escapeHtml(fontPreset)}"`,
    `data-custom-heading-weight="${headingWeight !== null ? 'true' : 'false'}"`,
    `data-custom-body-weight="${bodyWeight !== null ? 'true' : 'false'}"`,
    `data-custom-round="${fontRound > 0 ? 'true' : 'false'}"`,
    `data-numbered-headings="${pageSettings.numberedHeadings ? 'true' : 'false'}"`,
    `data-drop-cap="${pageSettings.dropCap ? 'true' : 'false'}"`,
    `data-cjk-indent="${pageSettings.cjkIndent ? 'true' : 'false'}"`,
    `data-lined="${pageSettings.linedPaper ? 'true' : 'false'}"`,
    `data-ink-saver="${inkSaver ? 'true' : 'false'}"`,
    `data-two-col="${!isMobile && pageSettings.twoColumn ? 'true' : 'false'}"`,
    `style="${inlineVars}"`,
  ].join(' ');

  const headerText = showHeaderFooter && showTitleHeader ? escapeHtml(title) : '';
  const pageNumberStyle = pageSettings.footerStyle || 'dash';

  const counterContent =
    pageNumberStyle === 'of'
      ? `counter(page) " / " counter(pages)`
      : pageNumberStyle === 'plain'
        ? `counter(page)`
        : pageNumberStyle === 'folio'
          ? `"FOLIO " counter(page)`
          : pageNumberStyle === 'ornament'
            ? `"· " counter(page) " ·"`
            : `"— " counter(page) " —"`;

  const pageWidth = isMobile ? '105mm' : paper.width;
  const pageHeight = isMobile ? '186mm' : paper.height;

  const printPageCss = isContinuous
    ? `
@page {
  margin: 0;
  background-color: ${resolvedBg};
}

* {
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

html, body {
  margin: 0 !important;
  padding: 0 !important;
  width: ${isMobile ? '105mm' : paper.width} !important;
  background-color: ${resolvedBg} !important;
  overflow: hidden !important;
}

.print-doc-wrapper {
  width: 100%;
  box-sizing: border-box;
  padding: ${margin.top}mm ${margin.right}mm ${margin.bottom + 2}mm ${margin.left}mm;
  font-size: ${fontScale}em;
}

.pdf-document {
  width: 100% !important;
  max-width: none !important;
  min-height: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  box-shadow: none !important;
  border: none !important;
  background-color: transparent !important;
}

.pdf-document .page-break {
  display: none !important;
}
`
    : `
@page {
  size: ${pageWidth} ${pageHeight};
  margin: ${margin.top}mm ${margin.right}mm ${margin.bottom}mm ${margin.left}mm;
  background-color: ${resolvedBg};
  ${showHeaderFooter ? `
  @top-left {
    content: "${headerText.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}";
    font-family: ${headerFont};
    font-size: ${isMobile ? '6.5pt' : '7.5pt'};
    color: ${headerInk};
    letter-spacing: 0.04em;
    vertical-align: bottom;
    padding-bottom: ${isMobile ? '2mm' : '3.5mm'};
    border-bottom: ${headerText ? `0.5pt solid ${headerRule}` : 'none'};
    margin-bottom: ${isMobile ? '2.5mm' : '4mm'};
    width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @top-right {
    content: "";
    border-bottom: ${headerText ? `0.5pt solid ${headerRule}` : 'none'};
    padding-bottom: ${isMobile ? '2mm' : '3.5mm'};
    margin-bottom: ${isMobile ? '2.5mm' : '4mm'};
  }
  @bottom-center {
    content: ${counterContent};
    font-family: ${headerFont};
    font-size: ${isMobile ? '7.2pt' : '8pt'};
    color: ${headerInk};
    letter-spacing: 0.08em;
    vertical-align: top;
    padding-top: ${isMobile ? '2mm' : '3mm'};
  }` : ''}
}

@page :first {
  @top-left { content: none; border-bottom: none; }
  @top-right { content: none; border-bottom: none; }
}

* {
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

html, body {
  margin: 0 !important;
  padding: 0 !important;
  background-color: ${resolvedBg} !important;
}

.print-doc-wrapper {
  width: 100%;
  box-sizing: border-box;
  font-size: ${fontScale}em;
}

.pdf-document {
  width: 100% !important;
  max-width: none !important;
  min-height: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  box-shadow: none !important;
  border: none !important;
  background-color: transparent !important;
}

.pdf-document .page-break {
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  visibility: hidden !important;
  break-after: page !important;
  page-break-after: always !important;
}

.pdf-document .page-break::before,
.pdf-document .page-break::after {
  display: none !important;
  content: none !important;
}
`;

  const commonPrintFixes = `
.pdf-document details {
  display: block !important;
}
.pdf-document details > summary {
  list-style: none;
}
.pdf-document details > summary::-webkit-details-marker {
  display: none;
}
.pdf-document pre.code-block,
.pdf-document pre.code-block code {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}
`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/katex/katex.min.css" />
  <style>${baseCss}</style>
  <style>${themeCss}</style>
  <style>${printPageCss}</style>
  <style>${commonPrintFixes}</style>
  ${customCss ? `<style>${customCss}</style>` : ''}
</head>
<body>
  <div class="print-doc-wrapper">
    <article class="pdf-document" ${dataAttrs}>
      ${html}
    </article>
  </div>
  <script>
    (function () {
      document.querySelectorAll('details').forEach(function (d) { d.open = true; });
      document.querySelectorAll('.katex-display').forEach(function (wrap) {
        var k = wrap.querySelector('.katex');
        if (!k) return;
        var available = wrap.clientWidth - 4;
        if (available > 0 && k.scrollWidth > available) {
          var ratio = Math.max(0.5, (available / k.scrollWidth) * 0.96);
          k.style.fontSize = ratio + 'em';
        }
      });
    })();
  </script>
</body>
</html>`;
}

async function handleExportPdf(req, res) {
  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { error: err.message });
    return;
  }

  let page;
  try {
    const layoutMode = resolveLayoutMode(payload?.pageSettings?.layoutMode);
    const isMobile = layoutMode !== 'desktop';
    const isMobileLong = layoutMode === 'mobile-long';
    const paperKey = PAPER_DIMS[payload?.pageSettings?.paperSize]
      ? payload.pageSettings.paperSize
      : 'A4';
    const pxWidth = isMobile ? 397 : PAPER_DIMS[paperKey].pxWidth;

    const standalone = buildStandaloneHtml(payload);
    const token = storeRenderHtml(standalone);
    const browser = await getBrowser();
    page = await browser.newPage();

    await page.setViewport({ width: pxWidth, height: 1123, deviceScaleFactor: 2 });

    const renderUrl = `http://${HOST}:${PORT}/__render/${token}`;
    await page.goto(renderUrl, { waitUntil: 'networkidle0', timeout: 30_000 });
    const scrollHeight = await page.evaluate(async () => {
      await document.fonts.ready;
      document.querySelectorAll('details').forEach((d) => {
        d.open = true;
      });
      document.querySelectorAll('.katex-display').forEach((wrap) => {
        const k = wrap.querySelector('.katex');
        if (!k) return;
        k.style.fontSize = '';
        const available = wrap.clientWidth - 4;
        if (available > 0 && k.scrollWidth > available) {
          const ratio = Math.max(0.5, (available / k.scrollWidth) * 0.96);
          k.style.fontSize = ratio + 'em';
        }
      });
      return Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      );
    });

    await page.emulateMediaType('print');

    let pdfBuffer;
    if (isMobileLong) {
      const heightMm = Math.min(5000, Math.max(186, Math.ceil((scrollHeight / 96) * 25.4) + 12));
      pdfBuffer = await page.pdf({
        width: '105mm',
        height: `${heightMm}mm`,
        printBackground: true,
        preferCSSPageSize: false,
        margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
        displayHeaderFooter: false,
      });
    } else {
      pdfBuffer = await page.pdf({
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
        displayHeaderFooter: false,
      });
    }

    renderStore.delete(token);

    const suffix = layoutMode === 'mobile-paged'
      ? '-手机版'
      : layoutMode === 'mobile-long'
        ? '-手机长页'
        : '';
    const safeName = `${sanitizeFilename(payload.title || 'Marquedipity')}${suffix}`;
    const asciiFallback = safeName.replace(/[^\x20-\x7E]/g, '_') || 'document';
    const encodedUtf8 = encodeURIComponent(`${safeName}.pdf`);

    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.length,
      'Content-Disposition': `attachment; filename="${asciiFallback}.pdf"; filename*=UTF-8''${encodedUtf8}`,
      'Cache-Control': 'no-store',
    });
    res.end(pdfBuffer);
  } catch (err) {
    console.error('[PDF Export Error]', err);
    sendJson(res, 500, { error: err?.message || 'PDF 生成失败' });
  } finally {
    if (page) {
      await page.close().catch(() => {});
    }
  }
}

async function handleExportPng(req, res) {
  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, { error: err.message });
    return;
  }

  let page;
  try {
    const layoutMode = resolveLayoutMode(payload?.pageSettings?.layoutMode);
    const isMobile = layoutMode !== 'desktop';
    const paperKey = PAPER_DIMS[payload?.pageSettings?.paperSize]
      ? payload.pageSettings.paperSize
      : 'A4';
    const pxWidth = isMobile ? 397 : PAPER_DIMS[paperKey].pxWidth;

    const standalone = buildStandaloneHtml(payload, { continuous: true });
    const token = storeRenderHtml(standalone);
    const browser = await getBrowser();
    page = await browser.newPage();

    await page.setViewport({ width: pxWidth, height: 900, deviceScaleFactor: 2 });
    const renderUrl = `http://${HOST}:${PORT}/__render/${token}`;
    await page.goto(renderUrl, { waitUntil: 'networkidle0', timeout: 30_000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      document.querySelectorAll('details').forEach((d) => { d.open = true; });
      document.querySelectorAll('.katex-display').forEach((wrap) => {
        const k = wrap.querySelector('.katex');
        if (!k) return;
        k.style.fontSize = '';
        const available = wrap.clientWidth - 4;
        if (available > 0 && k.scrollWidth > available) {
          k.style.fontSize = `${Math.max(0.5, (available / k.scrollWidth) * 0.96)}em`;
        }
      });
    });

    const pngBuffer = await page.screenshot({ type: 'png', fullPage: true });
    renderStore.delete(token);

    const suffix = isMobile ? '-手机长图' : '-长图';
    const safeName = `${sanitizeFilename(payload.title || 'Marquedipity')}${suffix}`;
    const asciiFallback = safeName.replace(/[^\x20-\x7E]/g, '_') || 'Marquedipity';

    res.writeHead(200, {
      'Content-Type': 'image/png',
      'Content-Length': pngBuffer.length,
      'Content-Disposition': `attachment; filename="${asciiFallback}.png"; filename*=UTF-8''${encodeURIComponent(`${safeName}.png`)}`,
      'Cache-Control': 'no-store',
    });
    res.end(pngBuffer);
  } catch (err) {
    console.error('[PNG Export Error]', err);
    sendJson(res, 500, { error: err?.message || '长图生成失败' });
  } finally {
    if (page) {
      await page.close().catch(() => {});
    }
  }
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = reqUrl.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      browserName: browserInfo ? browserInfo.name : null,
      browserFound: Boolean(browserInfo),
      variableFonts: {
        googleSansFlex: fs.existsSync(LOCAL_FONT_WHITELIST['GoogleSansFlex-VariableFont_ROND,opsz,slnt,wdth,wght.ttf']),
        notoSansSc: fs.existsSync(LOCAL_FONT_WHITELIST['NotoSansSC-VariableFont_wght.ttf']),
      },
    });
    return;
  }

  if (pathname === '/api/export-pdf' && req.method === 'POST') {
    handleExportPdf(req, res);
    return;
  }

  if (pathname === '/api/export-png' && req.method === 'POST') {
    handleExportPng(req, res);
    return;
  }

  if (pathname.startsWith('/__render/') && req.method === 'GET') {
    const token = pathname.slice('/__render/'.length);
    const entry = renderStore.get(token);
    if (!entry) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Render token expired');
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(entry.html);
    return;
  }

  if (pathname.startsWith('/katex/')) {
    const rel = pathname.slice('/katex/'.length);
    const filePath = safeJoin(KATEX_DIST_DIR, rel);
    if (serveStaticFile(res, filePath)) return;
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  if (pathname.startsWith('/local-fonts/')) {
    const name = decodeURIComponent(pathname.slice('/local-fonts/'.length));
    const fontPath = LOCAL_FONT_WHITELIST[name];
    if (fontPath && serveStaticFile(res, fontPath, 86400)) return;
    res.writeHead(404);
    res.end('Font not found');
    return;
  }

  if (fs.existsSync(DIST_DIR)) {
    const filePath = safeJoin(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
    if (serveStaticFile(res, filePath)) return;
    const indexHtml = path.join(DIST_DIR, 'index.html');
    if (serveStaticFile(res, indexHtml)) return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Marquedipity API server running. Build frontend with npm run build.');
});

server.listen(PORT, HOST, () => {
  console.log(
    `[Marquedipity] Listening on http://${HOST}:${PORT} | Browser: ${browserInfo ? `${browserInfo.name} (${browserInfo.path})` : 'NOT FOUND'}`,
  );
});

process.on('SIGINT', async () => {
  if (browserPromise) {
    const b = await browserPromise.catch(() => null);
    if (b) await b.close().catch(() => {});
  }
  process.exit(0);
});
