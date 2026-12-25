import baseDocumentCss from '../styles/base-document.css?raw';
import { resolveTypeSystem } from '../themes';
import { resolveDocumentColors } from '../themes/colorPresets';
import type { LayoutMode, PageSettings, PdfTheme } from '../themes/types';

export interface ExportPdfParams {
  html: string;
  theme: PdfTheme;
  customCss: string;
  title: string;
  pageSettings: PageSettings;
  overrideLayoutMode?: LayoutMode;
}

export interface ExportPdfResult {
  canceled?: boolean;
  fileName?: string;
  fileNames?: string[];
  targetPath?: string;
}

function buildPayload(params: ExportPdfParams) {
  const { html, theme, customCss, title, pageSettings, overrideLayoutMode } = params;
  const effectiveSettings: PageSettings = overrideLayoutMode
    ? { ...pageSettings, layoutMode: overrideLayoutMode }
    : pageSettings;
  const typeSystem = resolveTypeSystem(theme, effectiveSettings.fontPreset);
  const resolvedColors = resolveDocumentColors(theme, effectiveSettings);
  return {
    effectiveSettings,
    payload: {
      html,
      baseCss: baseDocumentCss,
      themeCss: theme.css,
      customCss,
      title: title || 'Marquedipity',
      themeId: theme.id,
      typeSystem,
      paperTone: resolvedColors.paperTone,
      colorVars: resolvedColors.cssVars,
      paperBg: resolvedColors.paperBg,
      headerInk: resolvedColors.inkMuted,
      headerRule: resolvedColors.ruleColor,
      headerFont: theme.headerFont,
      pageSettings: effectiveSettings,
    },
  };
}

function sanitizeLocalName(title: string): string {
  return (
    (title || 'Marquedipity')
      .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) || 'Marquedipity'
  );
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function exportPdf(params: ExportPdfParams): Promise<ExportPdfResult> {
  const { effectiveSettings, payload } = buildPayload(params);

  if (window.marquedipityDesktop?.isDesktop) {
    const res = await window.marquedipityDesktop.savePdf(payload);
    if (res.canceled) return { canceled: true };
    return {
      fileName: res.fileName,
      targetPath: res.filePath,
    };
  }

  const response = await fetch('/api/export-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errMsg = `导出失败 (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) errMsg = data.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errMsg);
  }

  const blob = await response.blob();
  const suffix =
    effectiveSettings.layoutMode === 'mobile-paged'
      ? '-手机版'
      : effectiveSettings.layoutMode === 'mobile-long'
        ? '-手机长页'
        : '';
  const fileName = `${sanitizeLocalName(params.title)}${suffix}.pdf`;
  triggerBrowserDownload(blob, fileName);
  return { fileName };
}

export async function exportBothPdfs(params: ExportPdfParams): Promise<ExportPdfResult> {
  const { payload } = buildPayload({ ...params, overrideLayoutMode: 'desktop' });

  if (window.marquedipityDesktop?.isDesktop) {
    const res = await window.marquedipityDesktop.saveBothPdfs(payload);
    if (res.canceled) return { canceled: true };
    return {
      fileNames: res.files,
      targetPath: res.dirPath,
    };
  }

  const d = await exportPdf({ ...params, overrideLayoutMode: 'desktop' });
  const m = await exportPdf({ ...params, overrideLayoutMode: 'mobile-paged' });
  return {
    fileNames: [d.fileName || '', m.fileName || ''].filter(Boolean),
  };
}

export async function exportPng(params: ExportPdfParams): Promise<ExportPdfResult> {
  const { effectiveSettings, payload } = buildPayload(params);

  if (window.marquedipityDesktop?.isDesktop) {
    const res = await window.marquedipityDesktop.savePng(payload);
    if (res.canceled) return { canceled: true };
    return {
      fileName: res.fileName,
      targetPath: res.filePath,
    };
  }

  const response = await fetch('/api/export-png', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errMsg = `导出长图失败 (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) errMsg = data.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errMsg);
  }

  const blob = await response.blob();
  const suffix = effectiveSettings.layoutMode !== 'desktop' ? '-手机长图' : '-长图';
  const fileName = `${sanitizeLocalName(params.title)}${suffix}.png`;
  triggerBrowserDownload(blob, fileName);
  return { fileName };
}
