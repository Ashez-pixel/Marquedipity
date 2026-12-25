import React, { useEffect, useRef, useState } from 'react';
import { Columns2, Eye, PenLine } from 'lucide-react';
import type { PageSettings, PdfTheme } from '../themes/types';
import { renderMermaidInContainer } from '../engine/mermaidRenderer';

export type WorkspaceView = 'split' | 'editor' | 'preview';

interface PreviewPaneProps {
  html: string;
  theme: PdfTheme;
  customCss: string;
  settings: PageSettings;
  viewMode: WorkspaceView;
  onViewModeChange: (mode: WorkspaceView) => void;
  hidden: boolean;
  articleRef: React.RefObject<HTMLElement>;
}

const PAPER_PX_WIDTH = {
  A4: 794,
  B5: 665,
  Letter: 816,
};

const MARGIN_PAD = {
  compact: '14mm 14mm 15mm 14mm',
  normal: '20mm 18mm 20mm 18mm',
  generous: '26mm 24mm 26mm 24mm',
};

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  html,
  theme,
  customCss,
  settings,
  viewMode,
  onViewModeChange,
  hidden,
  articleRef,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [containerWidth, setContainerWidth] = useState<number>(760);

  const isMobile = settings.layoutMode !== 'desktop';
  const baseWidth = isMobile ? 397 : PAPER_PX_WIDTH[settings.paperSize];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setContainerWidth(Math.max(320, el.clientWidth - 48));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    article.innerHTML = html;

    let cancelled = false;
    (async () => {
      await renderMermaidInContainer(article, theme, settings.inkSaver);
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
    })();

    return () => {
      cancelled = true;
    };
  }, [html, theme, settings.inkSaver, settings.layoutMode, settings.fontScale, articleRef]);

  const scale = zoom === 'fit' ? Math.min(1, containerWidth / baseWidth) : zoom;
  const resolvedPaperBg = settings.inkSaver ? '#FFFFFF' : theme.paperBg;
  const paddingCss = isMobile ? '11mm 9mm 12mm 9mm' : MARGIN_PAD[settings.marginPreset];

  const strongWeight =
    settings.bodyWeight !== null ? Math.min(900, settings.bodyWeight + 220) : undefined;

  const docStyle = {
    '--font-round': settings.fontRound,
    ...(settings.headingWeight !== null ? { '--heading-weight': settings.headingWeight } : {}),
    ...(settings.bodyWeight !== null
      ? { '--body-weight': settings.bodyWeight, '--strong-weight': strongWeight }
      : {}),
    fontSize: `${settings.fontScale}em`,
    backgroundColor: 'transparent',
  } as React.CSSProperties;

  const formatLabel =
    settings.layoutMode === 'mobile-paged'
      ? '105 × 186mm · 手机分页'
      : settings.layoutMode === 'mobile-long'
        ? '105mm · 手机连续长页'
        : `${settings.paperSize} · 电脑版`;

  return (
    <section className={`preview-pane${hidden ? ' is-hidden' : ''}`} aria-label="PDF 预览">
      {/* Inject active theme CSS and custom overrides */}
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
            {([0.75, 0.9, 1, 'fit'] as const).map((z) => (
              <button
                key={String(z)}
                type="button"
                className={`seg-btn${zoom === z ? ' is-active' : ''}`}
                onClick={() => setZoom(z)}
              >
                {z === 'fit' ? '适合' : `${Math.round(z * 100)}%`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="preview-scroll" ref={scrollRef}>
        <div
          className="paper-scale-wrap"
          style={{
            width: `${baseWidth}px`,
            transform: scale < 1 ? `scale(${scale})` : 'none',
            marginBottom: scale < 1 ? `-${(1 - scale) * 200}px` : 0,
          }}
        >
          <div
            className={`paper-sheet${isMobile ? ' is-mobile' : ''}${settings.layoutMode === 'mobile-paged' ? ' is-mobile-paged' : ''}`}
            style={
              {
                '--paper-bg': resolvedPaperBg,
                width: `${baseWidth}px`,
              } as React.CSSProperties
            }
          >
            <div className="paper-sheet-inner" style={{ padding: paddingCss }}>
              <article
                ref={articleRef}
                className="pdf-document"
                data-theme={theme.id}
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
          </div>
        </div>
      </div>
    </section>
  );
};
