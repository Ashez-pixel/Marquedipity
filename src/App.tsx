import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { EditorPane } from './components/EditorPane';
import { PreviewPane, type WorkspaceView } from './components/PreviewPane';
import { ThemeDrawer } from './components/ThemeDrawer';
import { BUILTIN_THEMES, getThemeById } from './themes';
import { DEFAULT_PAGE_SETTINGS, type LayoutMode, type PageSettings, type PdfTheme } from './themes/types';
import { renderMarkdownToHtml } from './engine/markdown';
import { exportBothPdfs, exportPdf } from './engine/exportPdf';
import { SAMPLE_MARKDOWN } from './engine/sampleDoc';

const STORAGE_KEYS = {
  markdown: 'marquedipity.markdown.v1',
  themeId: 'marquedipity.themeId.v1',
  settings: 'marquedipity.settings.v1',
  customCss: 'marquedipity.customCss.v1',
  title: 'marquedipity.title.v1',
};

interface ToastState {
  message: string;
  isError?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

function loadInitialSettings(): PageSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_PAGE_SETTINGS;
    return { ...DEFAULT_PAGE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PAGE_SETTINGS;
  }
}

export const App: React.FC = () => {
  const [markdown, setMarkdown] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.markdown);
    return saved !== null ? saved : SAMPLE_MARKDOWN;
  });
  const [themeId, setThemeId] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.themeId) || BUILTIN_THEMES[0].id,
  );
  const [pageSettings, setPageSettings] = useState<PageSettings>(loadInitialSettings);
  const [customCss, setCustomCss] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.customCss) || '',
  );
  const [manualTitle, setManualTitle] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.title) || '',
  );
  const [viewMode, setViewMode] = useState<WorkspaceView>('split');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportLabel, setExportLabel] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const articleRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeTheme = useMemo(() => getThemeById(themeId), [themeId]);

  const { html, detectedTitle } = useMemo(
    () => renderMarkdownToHtml(markdown, { cjkSpacing: pageSettings.cjkSpacing }),
    [markdown, pageSettings.cjkSpacing],
  );

  const resolvedTitle = manualTitle.trim() || detectedTitle || 'Marquedipity 文档';

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.markdown, markdown);
  }, [markdown]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.themeId, themeId);
  }, [themeId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(pageSettings));
  }, [pageSettings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customCss, customCss);
  }, [customCss]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.title, manualTitle);
  }, [manualTitle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        setViewMode((prev) => (prev === 'split' ? 'preview' : 'split'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void, isError = false) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ message, actionLabel, onAction, isError });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
    },
    [],
  );

  const handleSelectTheme = useCallback((theme: PdfTheme) => {
    setThemeId(theme.id);
    if (theme.defaults) {
      setPageSettings((prev) => ({
        ...prev,
        ...theme.defaults,
      }));
    }
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<PageSettings>) => {
    setPageSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetTypography = useCallback(() => {
    setPageSettings((prev) => ({
      ...prev,
      fontPreset: activeTheme.defaults?.fontPreset ?? 'theme',
      headingWeight: activeTheme.defaults?.headingWeight ?? null,
      bodyWeight: activeTheme.defaults?.bodyWeight ?? null,
      fontRound: activeTheme.defaults?.fontRound ?? 0,
      fontScale: 1,
    }));
  }, [activeTheme]);

  const handleExport = useCallback(
    async (mode?: LayoutMode | 'both') => {
      const target = mode || pageSettings.layoutMode;
      const articleHtml = articleRef.current?.innerHTML || html;
      setExporting(true);
      try {
        if (target === 'both') {
          setExportLabel('正在生成双端 PDF…');
          const res = await exportBothPdfs({
            html: articleHtml,
            theme: activeTheme,
            customCss,
            title: resolvedTitle,
            pageSettings,
          });
          if (res.canceled) return;
          const names = (res.fileNames || []).join('、');
          const openAction = res.targetPath && window.marquedipityDesktop
            ? () => window.marquedipityDesktop?.showInFolder(res.targetPath!)
            : undefined;
          showToast(`已导出 ${names}`, openAction ? '打开位置' : undefined, openAction);
        } else {
          setExportLabel(
            target === 'mobile-long'
              ? '正在生成手机长页…'
              : target === 'mobile-paged'
                ? '正在生成手机版…'
                : '正在生成 PDF…',
          );
          const res = await exportPdf({
            html: articleHtml,
            theme: activeTheme,
            customCss,
            title: resolvedTitle,
            pageSettings,
            overrideLayoutMode: target,
          });
          if (res.canceled) return;
          const openAction = res.targetPath && window.marquedipityDesktop
            ? () => window.marquedipityDesktop?.showInFolder(res.targetPath!)
            : undefined;
          showToast(`已导出 ${res.fileName}`, openAction ? '打开位置' : undefined, openAction);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'PDF 生成失败';
        showToast(msg, undefined, undefined, true);
      } finally {
        setExporting(false);
        setExportLabel('');
      }
    },
    [activeTheme, customCss, html, pageSettings, resolvedTitle, showToast],
  );

  const handlePrint = useCallback(() => {
    const prevStates: Array<[HTMLDetailsElement, boolean]> = [];
    document.querySelectorAll('details').forEach((d) => {
      prevStates.push([d, d.open]);
      d.open = true;
    });
    window.print();
    prevStates.forEach(([d, wasOpen]) => {
      d.open = wasOpen;
    });
  }, []);

  return (
    <div className="studio-shell">
      <TopBar
        title={resolvedTitle}
        onTitleChange={setManualTitle}
        themes={BUILTIN_THEMES}
        activeTheme={activeTheme}
        onSelectTheme={handleSelectTheme}
        pageSettings={pageSettings}
        onUpdateSettings={handleUpdateSettings}
        onResetTypography={handleResetTypography}
        onOpenThemeDrawer={() => setDrawerOpen(true)}
        onLoadSample={() => {
          setMarkdown(SAMPLE_MARKDOWN);
          setManualTitle('');
          showToast('已载入示例文档');
        }}
        onPrint={handlePrint}
        onExport={handleExport}
        exporting={exporting}
        exportLabel={exportLabel}
      />

      <main className="workspace">
        <EditorPane
          value={markdown}
          onChange={setMarkdown}
          smartPaste={pageSettings.smartPaste}
          onToggleSmartPaste={(enabled) => handleUpdateSettings({ smartPaste: enabled })}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          hidden={viewMode === 'preview'}
          fullWidth={viewMode === 'editor'}
          onNotify={(msg, actionLabel, onAction) => showToast(msg, actionLabel, onAction)}
        />
        <PreviewPane
          html={html}
          theme={activeTheme}
          customCss={customCss}
          settings={pageSettings}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          hidden={viewMode === 'editor'}
          articleRef={articleRef}
        />
      </main>

      <ThemeDrawer
        open={drawerOpen}
        themes={BUILTIN_THEMES}
        activeThemeId={activeTheme.id}
        customCss={customCss}
        onSelectTheme={handleSelectTheme}
        onCustomCssChange={setCustomCss}
        onClose={() => setDrawerOpen(false)}
      />

      {toast && (
        <div className={`toast${toast.isError ? ' is-error' : ''}`} role="status">
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
