import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileText,
  Layers,
  Loader2,
  Monitor,
  Palette,
  Printer,
  SlidersHorizontal,
  Smartphone,
  ScrollText,
} from 'lucide-react';
import type { LayoutMode, PageSettings, PdfTheme } from '../themes/types';
import { PageSettingsPopover } from './PageSettingsPopover';

interface TopBarProps {
  title: string;
  onTitleChange: (next: string) => void;
  themes: PdfTheme[];
  activeTheme: PdfTheme;
  onSelectTheme: (theme: PdfTheme) => void;
  pageSettings: PageSettings;
  onUpdateSettings: (patch: Partial<PageSettings>) => void;
  onResetTypography: () => void;
  onOpenThemeDrawer: () => void;
  onLoadSample: () => void;
  onPrint: () => void;
  onExport: (mode?: LayoutMode | 'both') => void;
  exporting: boolean;
  exportLabel: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  themes,
  activeTheme,
  onSelectTheme,
  pageSettings,
  onUpdateSettings,
  onResetTypography,
  onOpenThemeDrawer,
  onLoadSample,
  onPrint,
  onExport,
  exporting,
  exportLabel,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const quickThemes = themes.slice(0, 5);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand-mark">
          <span className="brand-seal">M</span>
          <span>Marquedipity</span>
        </div>
        <input
          className="doc-title-input"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="文档标题"
          aria-label="文档标题"
        />
        <button className="ui-btn ui-btn-ghost" type="button" onClick={onLoadSample} title="载入内置示例文档">
          <FileText size={14} />
          <span>载入示例</span>
        </button>
      </div>

      <div className="topbar-center">
        <div className="theme-pills" role="group" aria-label="快捷切换风格">
          {quickThemes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`theme-pill${theme.id === activeTheme.id ? ' is-active' : ''}`}
              onClick={() => onSelectTheme(theme)}
            >
              <span
                className="swatch-dot"
                style={{
                  background: `linear-gradient(135deg, ${theme.paperBg} 50%, ${theme.accentPrimary} 50%)`,
                }}
              />
              <span>{theme.name}</span>
            </button>
          ))}
        </div>
        <button className="ui-btn" type="button" onClick={onOpenThemeDrawer}>
          <Palette size={14} />
          <span>风格库</span>
        </button>
      </div>

      <div className="topbar-right">
        <div className="segmented" role="group" aria-label="输出版式">
          <button
            type="button"
            className={`seg-btn${pageSettings.layoutMode === 'desktop' ? ' is-active' : ''}`}
            onClick={() => onUpdateSettings({ layoutMode: 'desktop' })}
          >
            <Monitor size={13} />
            <span>电脑版</span>
          </button>
          <button
            type="button"
            className={`seg-btn${pageSettings.layoutMode === 'mobile-paged' ? ' is-active' : ''}`}
            onClick={() => onUpdateSettings({ layoutMode: 'mobile-paged' })}
          >
            <Smartphone size={13} />
            <span>手机分页</span>
          </button>
          <button
            type="button"
            className={`seg-btn${pageSettings.layoutMode === 'mobile-long' ? ' is-active' : ''}`}
            onClick={() => onUpdateSettings({ layoutMode: 'mobile-long' })}
          >
            <ScrollText size={13} />
            <span>手机长页</span>
          </button>
        </div>

        <div className="popover-anchor" ref={settingsRef}>
          <button
            type="button"
            className={`ui-btn${settingsOpen ? ' is-active' : ''}`}
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <SlidersHorizontal size={14} />
            <span>排版与字重</span>
          </button>
          {settingsOpen && (
            <PageSettingsPopover
              settings={pageSettings}
              activeTheme={activeTheme}
              onChange={onUpdateSettings}
              onResetTypography={onResetTypography}
            />
          )}
        </div>

        <button className="ui-btn" type="button" onClick={onPrint} title="调用系统打印">
          <Printer size={14} />
          <span>打印</span>
        </button>

        {exporting && (
          <span className="export-status" role="status">
            <Loader2 size={13} className="spin" />
            <span>{exportLabel}</span>
          </span>
        )}

        <div className="split-btn" ref={exportRef}>
          <button
            type="button"
            className="ui-btn ui-btn-primary split-main"
            disabled={exporting}
            onClick={() => onExport(pageSettings.layoutMode)}
          >
            <Download size={14} />
            <span>导出 PDF</span>
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-primary split-caret"
            disabled={exporting}
            aria-label="更多导出选项"
            onClick={() => setExportMenuOpen((v) => !v)}
          >
            <ChevronDown size={14} />
          </button>
          {exportMenuOpen && (
            <div className="dropdown-menu">
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExport('desktop');
                }}
              >
                <span className="menu-item-left">
                  <Monitor size={13} />
                  导出电脑版
                </span>
                <span className="menu-tag">{pageSettings.paperSize}</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExport('mobile-paged');
                }}
              >
                <span className="menu-item-left">
                  <Smartphone size={13} />
                  导出手机分页
                </span>
                <span className="menu-tag">9:16</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExport('mobile-long');
                }}
              >
                <span className="menu-item-left">
                  <ScrollText size={13} />
                  导出手机长页
                </span>
                <span className="menu-tag">单页</span>
              </button>
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExport('both');
                }}
              >
                <span className="menu-item-left">
                  <Layers size={13} />
                  同时导出电脑和手机版
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
