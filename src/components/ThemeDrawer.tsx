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

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="theme-drawer" onClick={(e) => e.stopPropagation()} aria-label="风格库">
        <div className="drawer-header">
          <h2 className="drawer-title">风格库</h2>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose} aria-label="关闭风格库">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="theme-grid">
            {themes.map((theme) => {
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
                        fontWeight: isFlex ? 260 : theme.id === 'swiss-editorial' ? 800 : 600,
                        color: theme.id === 'executive-brief' ? '#ffffff' : theme.inkPrimary,
                        background: theme.id === 'executive-brief' ? theme.accentPrimary : 'transparent',
                        padding: theme.id === 'executive-brief' ? '3px 6px' : '0',
                        borderRadius: theme.id === 'executive-brief' ? '3px' : '0',
                        borderLeft: theme.id === 'swiss-editorial' ? `3px solid ${theme.accentPrimary}` : 'none',
                        paddingLeft: theme.id === 'swiss-editorial' ? '6px' : undefined,
                        borderBottom:
                          theme.id === 'letter-stationery'
                            ? `1px solid ${theme.accentPrimary}`
                            : theme.id === 'vintage-press'
                              ? `1px solid ${theme.inkPrimary}`
                              : 'none',
                      }}
                    >
                      {theme.id === 'google-flex' ? 'Flex 细体' : '排印示例 Aa'}
                    </div>
                    <div className="swatch-bars">
                      <div className="swatch-bar" style={{ background: theme.accentPrimary, opacity: 0.9, width: '36%' }} />
                      <div className="swatch-bar" style={{ background: theme.inkPrimary }} />
                      <div className="swatch-bar short" style={{ background: theme.inkMuted }} />
                    </div>
                  </div>
                  <div className="theme-card-meta">
                    <div className="theme-card-name-row">
                      <span className="theme-card-name">{theme.name}</span>
                      <span className="theme-card-cat">{theme.category}</span>
                    </div>
                    <div className="theme-card-desc">{theme.summary}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="custom-css-box">
            <div className="setting-label-row">
              <span>自定义样式（CSS）</span>
              <div className="toolbar-group">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".css,text/css"
                  hidden
                  onChange={handleImportCss}
                />
                <button type="button" className="ui-btn" onClick={() => fileRef.current?.click()}>
                  <Upload size={12} />
                  <span>导入 CSS</span>
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-ghost"
                  disabled={!customCss}
                  onClick={() => onCustomCssChange('')}
                >
                  <RotateCcw size={12} />
                  <span>清空</span>
                </button>
              </div>
            </div>
            <textarea
              className="custom-css-textarea"
              value={customCss}
              onChange={(e) => onCustomCssChange(e.target.value)}
              placeholder={`.pdf-document {\n  --accent-primary: #1a73e8;\n}`}
              spellCheck={false}
            />
          </div>
        </div>
      </aside>
    </div>
  );
};
