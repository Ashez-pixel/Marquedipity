import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  ImageDown,
  Layers,
  Loader2,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  Printer,
  ScrollText,
  SlidersHorizontal,
  Smartphone,
  Sun,
} from 'lucide-react';
import type { LayoutMode, PageSettings, PdfTheme } from '../themes/types';
import { PageSettingsPopover } from './PageSettingsPopover';

interface TopBarProps {
  title: string;
  onTitleChange: (next: string) => void;
  activeTheme: PdfTheme;
  pageSettings: PageSettings;
  onUpdateSettings: (patch: Partial<PageSettings>) => void;
  onResetTypography: () => void;
  onOpenThemeDrawer: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  studioTheme: 'light' | 'dark';
  onToggleStudioTheme: () => void;
  onPrint: () => void;
  onExport: (mode?: LayoutMode | 'both' | 'png') => void;
  exporting: boolean;
  exportLabel: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  activeTheme,
  pageSettings,
  onUpdateSettings,
  onResetTypography,
  onOpenThemeDrawer,
  sidebarOpen,
  onToggleSidebar,
  studioTheme,
  onToggleStudioTheme,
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

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className={`ui-btn ui-btn-ghost${sidebarOpen ? ' is-active' : ''}`}
          onClick={onToggleSidebar}
          aria-label="切换文稿栏"
        >
          <PanelLeft size={15} />
          <span>文稿</span>
        </button>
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
      </div>

      <div className="topbar-center">
        <button
          type="button"
          className="ui-btn theme-trigger"
          onClick={onOpenThemeDrawer}
          title="切换或自定义排版风格"
        >
          <span
            className="swatch-dot"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.paperBg} 48%, ${activeTheme.accentPrimary} 52%)`,
            }}
          />
          <span>{activeTheme.name}</span>
          <Palette size={13} className="muted-icon" />
        </button>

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
      </div>

      <div className="topbar-right">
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

        <button
          type="button"
          className="ui-btn ui-btn-icon"
          onClick={onToggleStudioTheme}
          title={studioTheme === 'dark' ? '切换浅色工作台' : '切换深色工作台'}
          aria-label={studioTheme === 'dark' ? '切换浅色工作台' : '切换深色工作台'}
        >
          {studioTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        <button
          type="button"
          className="ui-btn ui-btn-icon"
          onClick={onPrint}
          title="调用系统打印"
          aria-label="打印"
        >
          <Printer size={14} />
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
                  导出电脑版 PDF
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
                  导出手机分页 PDF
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
                  导出手机长页 PDF
                </span>
                <span className="menu-tag">单页</span>
              </button>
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
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExport('png');
                }}
              >
                <span className="menu-item-left">
                  <ImageDown size={13} />
                  导出高清长图 PNG
                </span>
                <span className="menu-tag">2x</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
