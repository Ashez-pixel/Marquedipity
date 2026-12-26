import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { DocsSidebar, type SavedDoc } from './components/DocsSidebar';
import { EditorPane } from './components/EditorPane';
import { PreviewPane, type WorkspaceView } from './components/PreviewPane';
import { ThemeDrawer } from './components/ThemeDrawer';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BUILTIN_THEMES, getThemeById } from './themes';
import { DEFAULT_PAGE_SETTINGS, type LayoutMode, type PageSettings, type PdfTheme } from './themes/types';
import { renderMarkdownToHtml } from './engine/markdown';
import { exportBothPdfs, exportPdf, exportPng } from './engine/exportPdf';
import { SAMPLE_MARKDOWN } from './engine/sampleDoc';

const STORAGE_KEYS = {
  docs: 'marquedipity.docs.v1',
  activeDocId: 'marquedipity.activeDocId.v1',
  legacyMarkdown: 'marquedipity.markdown.v1',
  legacyTitle: 'marquedipity.title.v1',
  themeId: 'marquedipity.themeId.v1',
  settings: 'marquedipity.settings.v1',
  customCss: 'marquedipity.customCss.v1',
  studioTheme: 'marquedipity.studioTheme.v1',
  splitWidth: 'marquedipity.splitWidth.v1',
  syncScroll: 'marquedipity.syncScroll.v1',
  sidebarOpen: 'marquedipity.sidebarOpen.v1',
};

interface ToastState {
  message: string;
  isError?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

function makeId(): string {
  return `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialDocs(): SavedDoc[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.docs);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  const legacyContent = localStorage.getItem(STORAGE_KEYS.legacyMarkdown);
  const legacyTitle = localStorage.getItem(STORAGE_KEYS.legacyTitle) || '';
  return [
    {
      id: makeId(),
      title: legacyTitle,
      content: legacyContent !== null ? legacyContent : SAMPLE_MARKDOWN,
      updatedAt: Date.now(),
    },
  ];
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
  const [docs, setDocs] = useState<SavedDoc[]>(loadInitialDocs);
  const [activeDocId, setActiveDocId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.activeDocId);
    return saved || '';
  });
  const [themeId, setThemeId] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.themeId) || BUILTIN_THEMES[0].id,
  );
  const [pageSettings, setPageSettings] = useState<PageSettings>(loadInitialSettings);
  const [customCss, setCustomCss] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.customCss) || '',
  );
  const [studioTheme, setStudioTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem(STORAGE_KEYS.studioTheme) === 'dark' ? 'dark' : 'light',
  );
  const [splitWidth, setSplitWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.splitWidth));
    return Number.isFinite(saved) && saved >= 28 && saved <= 70 ? saved : 44;
  });
  const [syncScroll, setSyncScroll] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.syncScroll) !== 'false',
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.sidebarOpen) === 'true',
  );
  const [viewMode, setViewMode] = useState<WorkspaceView>('split');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportLabel, setExportLabel] = useState('');
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const articleRef = useRef<HTMLElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeDoc = useMemo(() => {
    return docs.find((d) => d.id === activeDocId) || docs[0];
  }, [docs, activeDocId]);

  const markdown = activeDoc.content;
  const manualTitle = activeDoc.title;

  const activeTheme = useMemo(() => getThemeById(themeId), [themeId]);

  const { html, detectedTitle } = useMemo(
    () => renderMarkdownToHtml(markdown, { cjkSpacing: pageSettings.cjkSpacing }),
    [markdown, pageSettings.cjkSpacing],
  );

  const resolvedTitle = manualTitle.trim() || detectedTitle || 'Marquedipity 文档';

  // Sync platform token (ready for future macOS Liquid Glass vibrancy) and .dark class for portaled overlays
  useEffect(() => {
    const isMac = window.marquedipityDesktop?.platform === 'darwin';
    document.documentElement.dataset.platform = isMac ? 'macos' : 'windows';
    document.documentElement.dataset.frameless = window.marquedipityDesktop?.isFrameless ? 'true' : 'false';
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', studioTheme === 'dark');
    window.marquedipityDesktop?.setStudioTheme?.(studioTheme);
  }, [studioTheme]);

  useEffect(() => {
    if (activeDoc && activeDoc.id !== activeDocId) {
      setActiveDocId(activeDoc.id);
    }
  }, [activeDoc, activeDocId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(docs));
  }, [docs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activeDocId, activeDoc.id);
  }, [activeDoc.id]);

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
    localStorage.setItem(STORAGE_KEYS.studioTheme, studioTheme);
  }, [studioTheme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.splitWidth, String(Math.round(splitWidth)));
  }, [splitWidth]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.syncScroll, String(syncScroll));
  }, [syncScroll]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sidebarOpen, String(sidebarOpen));
  }, [sidebarOpen]);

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

  useEffect(() => {
    if (!draggingSplit) return;
    const onMove = (e: MouseEvent) => {
      const ws = workspaceRef.current;
      if (!ws) return;
      const rect = ws.getBoundingClientRect();
      const sidebarOffset = sidebarOpen ? 232 : 0;
      const availableWidth = rect.width - sidebarOffset;
      if (availableWidth <= 0) return;
      const pct = ((e.clientX - rect.left - sidebarOffset) / availableWidth) * 100;
      setSplitWidth(Math.min(70, Math.max(28, pct)));
    };
    const onUp = () => setDraggingSplit(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [draggingSplit, sidebarOpen]);

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void, isError = false) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ message, actionLabel, onAction, isError });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
    },
    [],
  );

  const updateActiveDoc = useCallback(
    (patch: Partial<SavedDoc>) => {
      setDocs((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id ? { ...d, ...patch, updatedAt: Date.now() } : d,
        ),
      );
    },
    [activeDoc.id],
  );

  const handleCreateDoc = useCallback(() => {
    const next: SavedDoc = {
      id: makeId(),
      title: '',
      content: '',
      updatedAt: Date.now(),
    };
    setDocs((prev) => [next, ...prev]);
    setActiveDocId(next.id);
    if (viewMode === 'preview') setViewMode('split');
  }, [viewMode]);

  const handleLoadSample = useCallback(() => {
    updateActiveDoc({ content: SAMPLE_MARKDOWN, title: '' });
    showToast('已载入示例文档');
  }, [updateActiveDoc, showToast]);

  const handleDeleteDoc = useCallback(
    (id: string) => {
      setDocs((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((d) => d.id !== id);
        if (activeDoc.id === id) setActiveDocId(filtered[0].id);
        return filtered;
      });
    },
    [activeDoc.id],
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

  const handleEditorScrollRatio = useCallback((ratio: number) => {
    const el = previewScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) return;
    el.scrollTop = ratio * maxScroll;
  }, []);

  const handleExport = useCallback(
    async (mode?: LayoutMode | 'both' | 'png') => {
      const target = mode || pageSettings.layoutMode;
      const articleHtml = articleRef.current?.innerHTML || html;
      setExporting(true);
      try {
        if (target === 'png') {
          setExportLabel('正在生成长图…');
          const res = await exportPng({
            html: articleHtml,
            theme: activeTheme,
            customCss,
            title: resolvedTitle,
            pageSettings,
          });
          if (res.canceled) return;
          const openAction = res.targetPath && window.marquedipityDesktop
            ? () => window.marquedipityDesktop?.showInFolder(res.targetPath!)
            : undefined;
          showToast(`已导出 ${res.fileName}`, openAction ? '打开位置' : undefined, openAction);
        } else if (target === 'both') {
          setExportLabel('正在生成双版…');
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
              ? '正在生成长页…'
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
        const msg = err instanceof Error ? err.message : '导出失败';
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
    <TooltipProvider delay={350}>
      <div className="studio-shell" data-studio-theme={studioTheme}>
        <TopBar
          title={resolvedTitle}
          onTitleChange={(next) => updateActiveDoc({ title: next })}
          activeTheme={activeTheme}
          pageSettings={pageSettings}
          onUpdateSettings={handleUpdateSettings}
          onResetTypography={handleResetTypography}
          onOpenThemeDrawer={() => setDrawerOpen(true)}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          studioTheme={studioTheme}
          onToggleStudioTheme={() => setStudioTheme((v) => (v === 'dark' ? 'light' : 'dark'))}
          onPrint={handlePrint}
          onExport={handleExport}
          exporting={exporting}
          exportLabel={exportLabel}
        />

        <main className="workspace" ref={workspaceRef}>
          <DocsSidebar
            open={sidebarOpen}
            docs={docs}
            activeId={activeDoc.id}
            onSelect={setActiveDocId}
            onCreate={handleCreateDoc}
            onLoadSample={handleLoadSample}
            onDelete={handleDeleteDoc}
            onClose={() => setSidebarOpen(false)}
          />
          <EditorPane
            value={markdown}
            onChange={(next) => updateActiveDoc({ content: next })}
            smartPaste={pageSettings.smartPaste}
            onToggleSmartPaste={(enabled) => handleUpdateSettings({ smartPaste: enabled })}
            syncScroll={syncScroll}
            onToggleSyncScroll={setSyncScroll}
            onEditorScrollRatio={handleEditorScrollRatio}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            hidden={viewMode === 'preview'}
            fullWidth={viewMode === 'editor'}
            widthPercent={splitWidth}
            onNotify={(msg, actionLabel, onAction) => showToast(msg, actionLabel, onAction)}
          />
          {viewMode === 'split' && (
            <div
              className={cn('split-handle', draggingSplit && 'is-dragging')}
              role="separator"
              aria-orientation="vertical"
              aria-label="拖拽调整分栏宽度"
              onMouseDown={(e) => {
                e.preventDefault();
                setDraggingSplit(true);
              }}
              onDoubleClick={() => setSplitWidth(44)}
            />
          )}
          <PreviewPane
            title={resolvedTitle}
            html={html}
            theme={activeTheme}
            customCss={customCss}
            settings={pageSettings}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            hidden={viewMode === 'editor'}
            articleRef={articleRef}
            scrollContainerRef={previewScrollRef}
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
          <div className={cn('studio-toast', toast.isError && 'is-error')} role="status">
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                className="h-5 rounded-full px-2 text-[11px]"
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
              >
                {toast.actionLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </TooltipProvider>
  );
};
