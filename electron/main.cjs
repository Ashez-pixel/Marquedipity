const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, shell, protocol } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

// Fixed custom origin: bypasses system proxies/firewalls and guarantees persistent localStorage across launches
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

app.commandLine.appendSwitch('disable-gpu-sandbox');

const APP_ORIGIN = 'app://marquedipity';
const APP_ROOT = app.getAppPath();
const DIST_DIR = path.join(APP_ROOT, 'dist');
const KATEX_DIST_DIR = path.join(APP_ROOT, 'node_modules', 'katex', 'dist');

const FONT_FILES = [
  'GoogleSansFlex-VariableFont_ROND,opsz,slnt,wdth,wght.ttf',
  'NotoSansSC-VariableFont_wght.ttf',
];

function resolveLocalFontPath(fileName) {
  if (!FONT_FILES.includes(fileName)) return null;
  const candidates = [
    process.resourcesPath ? path.join(process.resourcesPath, 'fonts', fileName) : null,
    path.join(APP_ROOT, 'resources', 'fonts', fileName),
    process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Windows', 'Fonts', fileName)
      : null,
    path.join('C:\\Windows\\Fonts', fileName),
    path.join(os.homedir(), 'Library', 'Fonts', fileName),
    path.join('/Library/Fonts', fileName),
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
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

const renderStore = new Map();
let mainWindow = null;

function storeRenderHtml(html) {
  const token = crypto.randomBytes(12).toString('hex');
  renderStore.set(token, { html, createdAt: Date.now() });
  const cutoff = Date.now() - 120_000;
  for (const [k, v] of renderStore.entries()) {
    if (v.createdAt < cutoff) renderStore.delete(k);
  }
  return token;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilename(name) {
  const base = String(name || 'Marquedipity')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return base || 'Marquedipity';
}

function getLayoutSuffix(layoutMode) {
  if (layoutMode === 'mobile-paged') return '-手机版';
  if (layoutMode === 'mobile-long') return '-手机长页';
  return '';
}

function resolveLayoutMode(raw) {
  if (raw === 'mobile-paged' || raw === 'mobile-long') return raw;
  return 'desktop';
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

function buildStandaloneHtml(payload, options = {}) {
  const {
    html = '',
    baseCss = '',
    themeCss = '',
    customCss = '',
    title = 'Marquedipity 文档',
    themeId = 'google-flex',
    typeSystem: rawTypeSystem,
    paperTone: rawPaperTone,
    colorVars = {},
    paperBg = '#FFFFFF',
    headerInk = '#6B7280',
    headerRule = '#D1D5DB',
    headerFont = `'Noto Sans SC', 'Microsoft YaHei', 'PingFang SC', sans-serif`,
    pageSettings = {},
  } = payload || {};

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
  const headingWeight =
    Number.isFinite(Number(pageSettings.headingWeight)) && pageSettings.headingWeight !== null
      ? Math.min(900, Math.max(100, Math.round(Number(pageSettings.headingWeight))))
      : null;
  const bodyWeight =
    Number.isFinite(Number(pageSettings.bodyWeight)) && pageSettings.bodyWeight !== null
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
  ]
    .filter(Boolean)
    .join('; ');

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
}`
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
}`;

  const commonPrintFixes = `
.pdf-document details { display: block !important; }
.pdf-document details > summary { list-style: none; }
.pdf-document details > summary::-webkit-details-marker { display: none; }
.pdf-document pre.code-block,
.pdf-document pre.code-block code {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="${APP_ORIGIN}/katex/katex.min.css" />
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
</body>
</html>`;
}

async function renderPdfBuffer(payload) {
  const layoutMode = resolveLayoutMode(payload?.pageSettings?.layoutMode);
  const isMobile = layoutMode !== 'desktop';
  const isMobileLong = layoutMode === 'mobile-long';
  const paperKey = PAPER_DIMS[payload?.pageSettings?.paperSize]
    ? payload.pageSettings.paperSize
    : 'A4';
  const pxWidth = isMobile ? 397 : PAPER_DIMS[paperKey].pxWidth;

  const standalone = buildStandaloneHtml(payload);
  const token = storeRenderHtml(standalone);

  const printWin = new BrowserWindow({
    show: false,
    width: pxWidth,
    height: 1123,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  try {
    await printWin.loadURL(`${APP_ORIGIN}/__render/${token}`);

    const { scrollHeight, loadedFonts } = await printWin.webContents.executeJavaScript(`
      (async () => {
        await document.fonts.ready;
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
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
        const loadedFonts = Array.from(document.fonts)
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family);
        return {
          scrollHeight: Math.max(document.body.scrollHeight, document.documentElement.scrollHeight),
          loadedFonts: Array.from(new Set(loadedFonts)),
        };
      })()
    `);

    const pdfOptions = isMobileLong
      ? {
          printBackground: true,
          preferCSSPageSize: false,
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
          pageSize: {
            width: 105 / 25.4,
            height: Math.min(5000, Math.max(186, Math.ceil((scrollHeight / 96) * 25.4) + 12)) / 25.4,
          },
        }
      : {
          printBackground: true,
          preferCSSPageSize: true,
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
        };

    const data = await printWin.webContents.printToPDF(pdfOptions);
    return { buffer: Buffer.from(data), loadedFonts };
  } finally {
    renderStore.delete(token);
    if (!printWin.isDestroyed()) {
      printWin.destroy();
    }
  }
}

async function renderPngBuffer(payload) {
  const layoutMode = resolveLayoutMode(payload?.pageSettings?.layoutMode);
  const isMobile = layoutMode !== 'desktop';
  const paperKey = PAPER_DIMS[payload?.pageSettings?.paperSize]
    ? payload.pageSettings.paperSize
    : 'A4';
  const pxWidth = isMobile ? 397 : PAPER_DIMS[paperKey].pxWidth;

  const standalone = buildStandaloneHtml(payload, { continuous: true });
  const token = storeRenderHtml(standalone);

  const imgWin = new BrowserWindow({
    show: false,
    width: pxWidth,
    height: 900,
    webPreferences: {
      offscreen: true,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  try {
    await imgWin.loadURL(`${APP_ORIGIN}/__render/${token}`);

    const scrollHeight = await imgWin.webContents.executeJavaScript(`
      (async () => {
        await document.fonts.ready;
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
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
        return Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      })()
    `);

    const captureHeight = Math.min(8000, Math.max(300, Math.ceil(scrollHeight)));
    const scale = 2;
    imgWin.webContents.setZoomFactor(scale);
    imgWin.webContents.setFrameRate(10);
    imgWin.setContentSize(pxWidth * scale, captureHeight * scale);
    const pngBuf = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('长图渲染超时')), 8000);
      const onPaint = (_event, _dirty, image) => {
        if (!image || image.isEmpty()) return;
        const size = image.getSize();
        if (size.width >= pxWidth * scale - 20 && size.height >= captureHeight * scale - 20) {
          clearTimeout(timer);
          imgWin.webContents.removeListener('paint', onPaint);
          resolve(image.toPNG());
        }
      };
      imgWin.webContents.on('paint', onPaint);
      imgWin.webContents.invalidate();
    });
    return pngBuf;
  } finally {
    renderStore.delete(token);
    if (!imgWin.isDestroyed()) {
      imgWin.destroy();
    }
  }
}

function safeJoin(baseDir, urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const normalized = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(baseDir, normalized);
  if (!full.startsWith(baseDir)) return null;
  return full;
}

async function fileResponse(filePath, maxAge = 3600) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  const stat = fs.statSync(filePath);
  if (stat.isDirectory()) return null;
  const ext = path.extname(filePath).toLowerCase();
  const data = await fs.promises.readFile(filePath);
  return new Response(data, {
    status: 200,
    headers: {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : `public, max-age=${maxAge}`,
    },
  });
}

function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    try {
      const reqUrl = new URL(request.url);
      const pathname = decodeURIComponent(reqUrl.pathname || '/');

      if (pathname === '/api/health') {
        return new Response(
          JSON.stringify({
            ok: true,
            desktop: true,
            platform: process.platform,
            variableFonts: {
              googleSansFlex: Boolean(resolveLocalFontPath(FONT_FILES[0])),
              notoSansSc: Boolean(resolveLocalFontPath(FONT_FILES[1])),
            },
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
            },
          },
        );
      }

      if (pathname.startsWith('/__render/')) {
        const token = pathname.slice('/__render/'.length);
        const entry = renderStore.get(token);
        if (!entry) {
          return new Response('Render token expired', { status: 404 });
        }
        return new Response(entry.html, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }

      if (pathname.startsWith('/katex/')) {
        const filePath = safeJoin(KATEX_DIST_DIR, pathname.slice('/katex/'.length));
        const res = await fileResponse(filePath, 86400);
        return res || new Response('Not found', { status: 404 });
      }

      if (pathname.startsWith('/local-fonts/')) {
        const name = pathname.slice('/local-fonts/'.length);
        const fontPath = resolveLocalFontPath(name);
        const res = await fileResponse(fontPath, 86400);
        return res || new Response('Font not found', { status: 404 });
      }

      const filePath = safeJoin(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
      const res = await fileResponse(filePath);
      if (res) return res;

      const fallback = await fileResponse(path.join(DIST_DIR, 'index.html'));
      return fallback || new Response('Not found', { status: 404 });
    } catch (err) {
      return new Response(String(err?.message || err), { status: 500 });
    }
  });
}

function buildAppMenu() {
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
    return;
  }
  const template = [
    {
      label: 'Marquedipity',
      submenu: [
        { role: 'about', label: '关于 Marquedipity' },
        { type: 'separator' },
        { role: 'hide', label: '隐藏 Marquedipity' },
        { role: 'hideOthers', label: '隐藏其他' },
        { role: 'unhide', label: '全部显示' },
        { type: 'separator' },
        { role: 'quit', label: '退出 Marquedipity' },
      ],
    },
    {
      label: '文件',
      submenu: [{ role: 'close', label: '关闭窗口' }],
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新载入' },
        {
          label: '实际大小',
          accelerator: 'CmdOrCtrl+0',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.setZoomLevel(0);
              mainWindow.webContents.setZoomFactor(1);
            }
          },
        },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '切换全屏' },
      ],
    },
    {
      label: '窗口',
      submenu: [{ role: 'minimize', label: '最小化' }, { role: 'close', label: '关闭' }],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpc() {
  ipcMain.handle('marquedipity:save-pdf', async (_event, payload) => {
    const layoutMode = resolveLayoutMode(payload?.pageSettings?.layoutMode);
    const defaultName = `${sanitizeFilename(payload?.title || 'Marquedipity')}${getLayoutSuffix(layoutMode)}.pdf`;

    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: '导出 PDF',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'PDF 文档', extensions: ['pdf'] }],
    });

    if (canceled || !filePath) {
      return { canceled: true };
    }

    const { buffer } = await renderPdfBuffer(payload);
    fs.writeFileSync(filePath, buffer);
    return {
      canceled: false,
      filePath,
      fileName: path.basename(filePath),
    };
  });

  ipcMain.handle('marquedipity:save-both-pdfs', async (_event, payload) => {
    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: '选择导出文件夹',
      defaultPath: app.getPath('documents'),
      properties: ['openDirectory', 'createDirectory'],
    });

    if (canceled || !filePaths || !filePaths[0]) {
      return { canceled: true };
    }

    const dirPath = filePaths[0];
    const baseName = sanitizeFilename(payload?.title || 'Marquedipity');
    const desktopName = `${baseName}.pdf`;
    const mobileName = `${baseName}-手机版.pdf`;

    const desktopPayload = {
      ...payload,
      pageSettings: { ...(payload.pageSettings || {}), layoutMode: 'desktop' },
    };
    const mobilePayload = {
      ...payload,
      pageSettings: { ...(payload.pageSettings || {}), layoutMode: 'mobile-paged' },
    };

    const dRes = await renderPdfBuffer(desktopPayload);
    fs.writeFileSync(path.join(dirPath, desktopName), dRes.buffer);
    const mRes = await renderPdfBuffer(mobilePayload);
    fs.writeFileSync(path.join(dirPath, mobileName), mRes.buffer);

    return {
      canceled: false,
      dirPath,
      files: [desktopName, mobileName],
    };
  });

  ipcMain.handle('marquedipity:save-png', async (_event, payload) => {
    const layoutMode = resolveLayoutMode(payload?.pageSettings?.layoutMode);
    const suffix = layoutMode !== 'desktop' ? '-手机长图' : '-长图';
    const defaultName = `${sanitizeFilename(payload?.title || 'Marquedipity')}${suffix}.png`;

    const win = BrowserWindow.getFocusedWindow() || mainWindow;
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: '导出高清长图 PNG',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'PNG 图片', extensions: ['png'] }],
    });

    if (canceled || !filePath) {
      return { canceled: true };
    }

    const buffer = await renderPngBuffer(payload);
    fs.writeFileSync(filePath, buffer);
    return {
      canceled: false,
      filePath,
      fileName: path.basename(filePath),
    };
  });

  ipcMain.handle('marquedipity:show-in-folder', async (_event, targetPath) => {
    if (targetPath && fs.existsSync(targetPath)) {
      shell.showItemInFolder(targetPath);
    }
  });

  ipcMain.on('marquedipity:set-theme', (_event, theme) => {
    nativeTheme.themeSource = theme === 'dark' ? 'dark' : 'light';
  });
}

function createMainWindow() {
  const isMac = process.platform === 'darwin';
  const iconWin = path.join(APP_ROOT, 'build', 'icon.ico');
  const iconPng = path.join(APP_ROOT, 'build', 'icon.png');
  const iconPath = process.platform === 'win32'
    ? (fs.existsSync(iconWin) ? iconWin : undefined)
    : (fs.existsSync(iconPng) ? iconPng : undefined);

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 960,
    minHeight: 620,
    title: 'Marquedipity',
    backgroundColor: isMac ? '#00000000' : '#f4f3ef',
    autoHideMenuBar: !isMac,
    icon: iconPath,
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset',
          trafficLightPosition: { x: 14, y: 16 },
          vibrancy: 'under-window',
          visualEffectState: 'followWindow',
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setZoomFactor(1);
  mainWindow.webContents.setZoomLevel(0);
  mainWindow.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {});

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.setZoomLevel(0);
    mainWindow.webContents.setZoomFactor(1);
  });

  // Prevent accidental Ctrl+wheel / Ctrl+plus zoom from breaking the studio chrome
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.control || input.meta)) {
      if (input.key === '0' || input.key === '=' || input.key === '+' || input.key === '-') {
        event.preventDefault();
        mainWindow.webContents.setZoomLevel(0);
        mainWindow.webContents.setZoomFactor(1);
      }
    }
  });

  mainWindow.loadURL(`${APP_ORIGIN}/`);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function countPdfPages(buf) {
  const text = buf.toString('latin1');
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

async function runSmokeTest(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const fontFaceCss = `
    @font-face {
      font-family: 'Google Sans Flex VF';
      src: url('${APP_ORIGIN}/local-fonts/GoogleSansFlex-VariableFont_ROND,opsz,slnt,wdth,wght.ttf') format('truetype');
      font-weight: 100 1000;
    }
    @font-face {
      font-family: 'Noto Sans SC VF';
      src: url('${APP_ORIGIN}/local-fonts/NotoSansSC-VariableFont_wght.ttf') format('truetype');
      font-weight: 100 900;
    }
  `;
  const sampleHtml = `
    <h1 style="font-family:'Google Sans Flex VF','Noto Sans SC VF',sans-serif;font-weight:260;">Marquedipity 排版验证</h1>
    <p style="font-family:'Google Sans Flex VF','Noto Sans SC VF',sans-serif;font-weight:340;">这是一段用于验证打包后独立桌面端 PDF 渲染、可变细体字体与电脑/手机双版式导出的测试正文。</p>
    <p>${'持续阅读段落验证。'.repeat(45)}</p>
    <p>${'第二段用于确保手机分页模式会生成多页而手机长页保持单页连续输出。'.repeat(35)}</p>
  `;

  const modes = ['desktop', 'mobile-paged', 'mobile-long'];
  const results = [];
  for (const mode of modes) {
    const { buffer, loadedFonts } = await renderPdfBuffer({
      html: sampleHtml,
      baseCss: fontFaceCss,
      themeCss: '',
      customCss: '',
      title: `marquedipity-smoke-${mode}`,
      themeId: 'google-flex',
      paperBg: mode === 'mobile-long' ? '#FBF8F1' : '#FFFFFF',
      pageSettings: {
        layoutMode: mode,
        paperSize: 'A4',
        marginPreset: 'normal',
        fontScale: 1,
        fontPreset: 'google-flex',
        headingWeight: 260,
        bodyWeight: 340,
        fontRound: 15,
        showHeaderFooter: true,
        showTitleHeader: true,
      },
    });
    const outPath = path.join(outDir, `marquedipity-smoke-${mode}.pdf`);
    fs.writeFileSync(outPath, buffer);
    results.push({
      mode,
      outPath,
      isPdf: buffer.subarray(0, 5).toString('ascii') === '%PDF-',
      size: buffer.length,
      pages: countPdfPages(buffer),
      loadedFonts,
    });
  }

  const pngBuffer = await renderPngBuffer({
    html: sampleHtml,
    baseCss: fontFaceCss,
    themeCss: '',
    customCss: '',
    title: 'marquedipity-smoke-mobile',
    themeId: 'google-flex',
    paperBg: '#FBF8F1',
    pageSettings: {
      layoutMode: 'mobile-long',
      paperSize: 'A4',
      marginPreset: 'normal',
      fontScale: 1,
      fontPreset: 'google-flex',
      headingWeight: 260,
      bodyWeight: 340,
      fontRound: 15,
    },
  });
  const pngPath = path.join(outDir, 'marquedipity-smoke-mobile.png');
  fs.writeFileSync(pngPath, pngBuffer);
  const pngSig = pngBuffer.subarray(0, 4).toString('hex');
  results.push({
    mode: 'mobile-png',
    outPath: pngPath,
    isPng: pngSig === '89504e47',
    size: pngBuffer.length,
  });

  console.log(JSON.stringify({ ok: true, results }, null, 2));
}

app.whenReady().then(async () => {
  registerAppProtocol();

  const smokeArg = process.argv.find((a) => a.startsWith('--smoke-test='));
  if (smokeArg) {
    const outDir = smokeArg.slice('--smoke-test='.length);
    try {
      await runSmokeTest(outDir);
      app.exit(0);
    } catch (err) {
      console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }));
      app.exit(1);
    }
    return;
  }

  buildAppMenu();
  registerIpc();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

const isSmokeTest = process.argv.some((a) => a.startsWith('--smoke-test='));

app.on('window-all-closed', () => {
  if (isSmokeTest) return;
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
