import React, { useRef } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import type { PdfTheme } from '../themes/types';

interface ThemeDrawerProps {
  open: boolean;
  themes: PdfTheme[];
  activeThemeId: string;
  customCss: string;
  onSelectTheme: (theme: PdfTheme) => void;
  onCustomCssChange: (css: string) => void;
  onClose: () => void;
}

export const ThemeDrawer: React.FC<ThemeDrawerProps> = ({
  open,
  themes,
  activeThemeId,
  customCss,
  onSelectTheme,
  onCustomCssChange,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleImportCss = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      onCustomCssChange(customCss ? `${customCss}\n\n/* ${file.name} */\n${content}` : content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const sansThemes = themes.filter((t) => t.typeSystem === 'sans');
  const serifThemes = themes.filter((t) => t.typeSystem === 'serif');

  const renderThemeCard = (theme: PdfTheme) => {
    const isActive = theme.id === activeThemeId;
    const isFlex = theme.id === 'google-flex';
    return (
      <button
        key={theme.id}
        type="button"
        className={`theme-card${isActive ? ' is-active' : ''}`}
        onClick={() => onSelectTheme(theme)}
      >
        <div
          className="theme-swatch"
          style={{
            background: theme.paperBg,
            color: theme.inkPrimary,
            borderBottomColor: theme.ruleColor,
          }}
        >
          <div
            className="swatch-line-title"
            style={{
              fontFamily: theme.headerFont,
              fontWeight: isFlex ? 280 : theme.id === 'swiss-editorial' ? 800 : 600,
              color: theme.id === 'executive-brief' ? theme.accentPrimary : theme.inkPrimary,
              borderTop:
                theme.id === 'executive-brief'
                  ? `2.5px solid ${theme.accentPrimary}`
                  : theme.id === 'vintage-press'
                    ? `1.5px solid ${theme.inkPrimary}`
                    : 'none',
              paddingTop:
                theme.id === 'executive-brief' || theme.id === 'vintage-press' ? '4px' : '0',
              borderLeft: theme.id === 'swiss-editorial' ? `3px solid ${theme.accentPrimary}` : 'none',
              paddingLeft: theme.id === 'swiss-editorial' ? '6px' : undefined,
              borderBottom:
                theme.id === 'letter-stationery'
                  ? `1px solid ${theme.accentPrimary}`
                  : theme.id === 'vintage-press'
                    ? `0.8px solid ${theme.inkPrimary}`
                    : 'none',
              paddingBottom:
                theme.id === 'letter-stationery' || theme.id === 'vintage-press' ? '3px' : '0',
            }}
          >
            {theme.id === 'google-flex' ? 'Flex 细体' : '排印示例'}
          </div>
          <div className="swatch-bars">
            <div className="swatch-bar" style={{ background: theme.accentPrimary, opacity: 0.72, width: '32%' }} />
            <div className="swatch-bar" style={{ background: theme.inkPrimary }} />
            <div className="swatch-bar short" style={{ background: theme.inkMuted }} />
          </div>
        </div>
        <div className="theme-card-meta">
          <div className="theme-card-name">{theme.name}</div>
          <div className="theme-card-desc">{theme.summary}</div>
        </div>
      </button>
    );
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="theme-drawer" onClick={(e) => e.stopPropagation()} aria-label="风格库">
        <div className="drawer-header">
          <h2 className="drawer-title">风格</h2>
          <button type="button" className="ui-btn ui-btn-ghost sidebar-icon-btn" onClick={onClose} aria-label="关闭风格库">
            <X size={15} />
          </button>
        </div>

        <div className="drawer-body">
          {sansThemes.length > 0 && (
            <section className="theme-group" aria-label="无衬线风格">
              <div className="theme-group-header">
                <span className="theme-group-title">无衬线</span>
                <span className="theme-group-count">{sansThemes.length}</span>
              </div>
              <div className="theme-grid">{sansThemes.map(renderThemeCard)}</div>
            </section>
          )}

          {serifThemes.length > 0 && (
            <section className="theme-group" aria-label="有衬线风格">
              <div className="theme-group-header">
                <span className="theme-group-title">有衬线</span>
                <span className="theme-group-count">{serifThemes.length}</span>
              </div>
              <div className="theme-grid">{serifThemes.map(renderThemeCard)}</div>
            </section>
          )}

          <div className="custom-css-box">
            <div className="setting-label-row">
              <span>自定义 CSS</span>
              <div className="toolbar-group">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".css,text/css"
                  hidden
                  onChange={handleImportCss}
                />
                <button type="button" className="ui-btn ui-btn-outlined" style={{ height: 24, fontSize: 11.5 }} onClick={() => fileRef.current?.click()}>
                  <Upload size={11} />
                  <span>导入</span>
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-ghost"
                  style={{ height: 24, fontSize: 11.5 }}
                  disabled={!customCss}
                  onClick={() => onCustomCssChange('')}
                >
                  <RotateCcw size={11} />
                  <span>清空</span>
                </button>
              </div>
            </div>
            <textarea
              className="custom-css-textarea"
              value={customCss}
              onChange={(e) => onCustomCssChange(e.target.value)}
              placeholder={`.pdf-document {\n  --accent-primary: #1d4ed8;\n}`}
              spellCheck={false}
            />
          </div>
        </div>
      </aside>
    </div>
  );
};
