import React, { useEffect, useRef, useState } from 'react';
import { Columns2, Eye, Minus, PenLine, Plus } from 'lucide-react';
import { resolveTypeSystem } from '../themes';
import { resolveDocumentColors } from '../themes/colorPresets';
import type { FooterStyle, PageSettings, PdfTheme } from '../themes/types';
import { renderMermaidInContainer } from '../engine/mermaidRenderer';

export type WorkspaceView = 'split' | 'editor' | 'preview';

interface PreviewPaneProps {
  title: string;
  html: string;
  theme: PdfTheme;
  customCss: string;
  settings: PageSettings;
  viewMode: WorkspaceView;
  onViewModeChange: (mode: WorkspaceView) => void;
  hidden: boolean;
  articleRef: React.RefObject<HTMLElement>;
  scrollContainerRef: React.RefObject<HTMLDivElement>;
}

const PAPER_PX_WIDTH = {
  A4: 794,
  B5: 665,
  Letter: 816,
};

const PAPER_PX_HEIGHT = {
  A4: 1123,
  B5: 945,
  Letter: 1056,
};

const MOBILE_PAGE_HEIGHT_PX = 703; // 186mm at 96dpi

const MARGIN_PAD = {
  compact: '14mm 14mm 15mm 14mm',
  normal: '20mm 18mm 20mm 18mm',
  generous: '26mm 24mm 26mm 24mm',
};

function formatPreviewFooter(pageNum: number, totalPages: number, style: FooterStyle): string {
  switch (style) {
    case 'of':
      return `${pageNum} / ${totalPages}`;
    case 'plain':
      return `${pageNum}`;
    case 'folio':
      return `FOLIO ${pageNum}`;
    case 'ornament':
      return `· ${pageNum} ·`;
    default:
      return `— ${pageNum} —`;
  }
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  title,
  html,
  theme,
  customCss,
  settings,
  viewMode,
  onViewModeChange,
  hidden,
  articleRef,
  scrollContainerRef,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [containerWidth, setContainerWidth] = useState<number>(760);
  const [sheetHeight, setSheetHeight] = useState<number>(PAPER_PX_HEIGHT.A4);

  const isMobile = settings.layoutMode !== 'desktop';
  const isMobileLong = settings.layoutMode === 'mobile-long';
  const resolvedColors = resolveDocumentColors(theme, settings);
  const baseWidth = isMobile ? 397 : PAPER_PX_WIDTH[settings.paperSize];
  const singlePageHeight = isMobile ? MOBILE_PAGE_HEIGHT_PX : PAPER_PX_HEIGHT[settings.paperSize];

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const measure = () => setContainerWidth(Math.max(300, el.clientWidth - 48));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollContainerRef]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const updateHeight = () => {
      setSheetHeight(Math.max(100, sheet.scrollHeight));
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(sheet);
    return () => ro.disconnect();
  }, [html, theme, settings.layoutMode, settings.fontScale, settings.paperSize, settings.marginPreset]);

  useEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    article.innerHTML = html;

    let cancelled = false;
    (async () => {
      await renderMermaidInContainer(article, theme, resolvedColors);
      if (cancelled) return;
      article.querySelectorAll<HTMLElement>('.katex-display').forEach((wrap) => {
        const k = wrap.querySelector<HTMLElement>('.katex');
        if (!k) return;
        k.style.fontSize = '';
        const avail = wrap.clientWidth - 4;
        if (avail > 0 && k.scrollWidth > avail) {
          k.style.fontSize = `${Math.max(0.55, (avail / k.scrollWidth) * 0.96)}em`;
        }
      });
      if (sheetRef.current) {
        setSheetHeight(Math.max(100, sheetRef.current.scrollHeight));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    html,
    theme,
    settings.inkSaver,
    settings.pageBgColor,
    settings.textColor,
    settings.layoutMode,
    settings.fontScale,
    articleRef,
  ]);

  const typeSystem = resolveTypeSystem(theme, settings.fontPreset);
  const scale = zoom === 'fit' ? Math.min(1, containerWidth / baseWidth) : zoom;
  const resolvedPaperBg = resolvedColors.paperBg;
  const paddingCss = isMobile ? '11mm 9mm 12mm 9mm' : MARGIN_PAD[settings.marginPreset];

  const pageCount = isMobileLong ? 1 : Math.max(1, Math.ceil((sheetHeight - 16) / singlePageHeight));
  const pageBreaks: number[] = [];
  if (!isMobileLong && pageCount > 1) {
    for (let i = 1; i < pageCount; i++) {
      pageBreaks.push(i * singlePageHeight);
    }
  }

  const approxLongMm = Math.round((sheetHeight / 96) * 25.4);
  const formatLabel =
    settings.layoutMode === 'mobile-paged'
      ? `手机分页 · ${pageCount} 页`
      : settings.layoutMode === 'mobile-long'
        ? `手机长页 · ${approxLongMm}mm`
        : `${settings.paperSize} · ${pageCount} 页`;

  const strongWeight =
    settings.bodyWeight !== null ? Math.min(900, settings.bodyWeight + 220) : undefined;

  const docStyle = {
    '--font-round': settings.fontRound,
    ...(settings.headingWeight !== null ? { '--heading-weight': settings.headingWeight } : {}),
    ...(settings.bodyWeight !== null
      ? { '--body-weight': settings.bodyWeight, '--strong-weight': strongWeight }
      : {}),
    ...resolvedColors.cssVars,
    fontSize: `${settings.fontScale}em`,
    backgroundColor: 'transparent',
  } as React.CSSProperties;

  const scaledHeightReserve = scale < 1 ? `${Math.round(sheetHeight * scale)}px` : undefined;

  return (
    <section className={`preview-pane${hidden ? ' is-hidden' : ''}`} aria-label="PDF 预览">
      <style>{theme.css}</style>
      {customCss && <style>{customCss}</style>}

      <div className="pane-toolbar">
        <div className="toolbar-group">
          <div className="segmented" role="group" aria-label="视图模式">
            <button
              type="button"
              className={`seg-btn${viewMode === 'split' ? ' is-active' : ''}`}
              onClick={() => onViewModeChange('split')}
            >
              <Columns2 size={12} />
              <span>分屏</span>
            </button>
            <button
              type="button"
              className={`seg-btn${viewMode === 'editor' ? ' is-active' : ''}`}
              onClick={() => onViewModeChange('editor')}
            >
              <PenLine size={12} />
              <span>仅编辑</span>
            </button>
            <button
              type="button"
              className={`seg-btn${viewMode === 'preview' ? ' is-active' : ''}`}
              onClick={() => onViewModeChange('preview')}
            >
              <Eye size={12} />
              <span>仅预览</span>
            </button>
          </div>
          <span className="format-badge">{formatLabel}</span>
        </div>

        <div className="toolbar-group">
          <div className="segmented" role="group" aria-label="预览缩放">
            <button
              type="button"
              className="seg-btn seg-icon-btn"
              aria-label="缩小预览"
              onClick={() => {
                const base = zoom === 'fit' ? scale : zoom;
                setZoom(Math.max(0.5, Math.round((base - 0.1) * 10) / 10));
              }}
            >
              <Minus size={12} />
            </button>
            <button
              type="button"
              className="seg-btn"
              style={{ minWidth: 44, justifyContent: 'center' }}
              title="点击切换适合宽度或 100%"
              onClick={() => setZoom((z) => (z === 'fit' ? 1 : 'fit'))}
            >
              {zoom === 'fit' ? '适合' : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              className="seg-btn seg-icon-btn"
              aria-label="放大预览"
              onClick={() => {
                const base = zoom === 'fit' ? scale : zoom;
                setZoom(Math.min(1.4, Math.round((base + 0.1) * 10) / 10));
              }}
            >
              <Plus size={12} />
            </button>
          </div>
        </div>
      </div>

      <div className="preview-scroll" ref={scrollContainerRef}>
        <div
          className="paper-viewport-slot"
          style={{
            width: `${Math.round(baseWidth * scale)}px`,
            height: scaledHeightReserve,
          }}
        >
          <div
            className="paper-scale-wrap"
            style={{
              width: `${baseWidth}px`,
              transform: scale < 1 ? `scale(${scale})` : 'none',
            }}
          >
            <div
              ref={sheetRef}
              className={`paper-sheet${isMobile ? ' is-mobile' : ''}`}
              style={
                {
                  '--paper-bg': resolvedPaperBg,
                  width: `${baseWidth}px`,
                  minHeight: isMobileLong ? '400px' : `${singlePageHeight}px`,
                } as React.CSSProperties
              }
            >
              {settings.showHeaderFooter && !isMobileLong && settings.showTitleHeader && (
                <div
                  className="preview-running-header"
                  style={{
                    color: resolvedColors.inkMuted,
                    borderBottomColor: resolvedColors.ruleColor,
                    fontFamily: theme.headerFont,
                    paddingLeft: isMobile ? '9mm' : undefined,
                    paddingRight: isMobile ? '9mm' : undefined,
                  }}
                >
                  <span>{title}</span>
                </div>
              )}

              <div className="paper-sheet-inner" style={{ padding: paddingCss }}>
                <article
                  ref={articleRef}
                  className="pdf-document"
                  data-theme={theme.id}
                  data-type-system={typeSystem}
                  data-paper-tone={resolvedColors.paperTone}
                  data-layout={isMobile ? 'mobile' : 'desktop'}
                  data-font-preset={settings.fontPreset}
                  data-custom-heading-weight={settings.headingWeight !== null ? 'true' : 'false'}
                  data-custom-body-weight={settings.bodyWeight !== null ? 'true' : 'false'}
                  data-custom-round={settings.fontRound > 0 ? 'true' : 'false'}
                  data-numbered-headings={settings.numberedHeadings ? 'true' : 'false'}
                  data-drop-cap={settings.dropCap ? 'true' : 'false'}
                  data-cjk-indent={settings.cjkIndent ? 'true' : 'false'}
                  data-lined={settings.linedPaper ? 'true' : 'false'}
                  data-ink-saver={settings.inkSaver ? 'true' : 'false'}
                  data-two-col={!isMobile && settings.twoColumn ? 'true' : 'false'}
                  style={docStyle}
                />
              </div>

              {/* Visual pagination break indicators (preview-only) */}
              {pageBreaks.map((topPx, idx) => (
                <div
                  key={topPx}
                  className="preview-page-guide"
                  style={{ top: `${topPx}px` }}
                  aria-hidden="true"
                >
                  {settings.showHeaderFooter && (
                    <span
                      className="preview-guide-footer"
                      style={{ color: resolvedColors.inkMuted, fontFamily: theme.headerFont }}
                    >
                      {formatPreviewFooter(idx + 1, pageCount, settings.footerStyle)}
                    </span>
                  )}
                  <span className="preview-guide-pill">
                    第 {idx + 2} 页
                  </span>
                </div>
              ))}

              {settings.showHeaderFooter && !isMobileLong && (
                <div
                  className="preview-running-footer"
                  style={{ color: resolvedColors.inkMuted, fontFamily: theme.headerFont }}
                  aria-hidden="true"
                >
                  {formatPreviewFooter(pageCount, pageCount, settings.footerStyle)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
