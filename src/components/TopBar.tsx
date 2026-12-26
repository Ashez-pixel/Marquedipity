import React from 'react';
import {
  ChevronDown,
  Download,
  ImageDown,
  Layers,
  Loader2,
  Monitor,
  Moon,
  PanelLeft,
  Printer,
  ScrollText,
  SlidersHorizontal,
  Smartphone,
  Sun,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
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
  return (
    <header className="topbar studio-chrome">
      <div className="topbar-left">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            'rounded-full px-2.5 text-xs',
            sidebarOpen && 'bg-accent text-accent-foreground',
          )}
          onClick={onToggleSidebar}
          aria-label="切换文稿栏"
        >
          <PanelLeft data-icon="inline-start" />
          <span>文稿</span>
        </Button>

        <Separator orientation="vertical" className="my-3 h-4" />

        <div className="brand-mark">
          <span className="brand-seal">M</span>
          <span className="brand-name">Marquedipity</span>
        </div>

        <Input
          className="doc-title-input h-7 rounded-full border-transparent bg-transparent px-2.5 text-xs font-medium hover:bg-muted/70 focus-visible:bg-card focus-visible:border-border"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="文档标题"
          aria-label="文档标题"
        />
      </div>

      <div className="topbar-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="studio-glass-pill rounded-full px-3 text-xs font-medium"
          onClick={onOpenThemeDrawer}
          aria-label="选择风格"
        >
          <span
            className="swatch-dot"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.paperBg} 48%, ${activeTheme.accentPrimary} 52%)`,
            }}
          />
          <span>{activeTheme.name}</span>
          <ChevronDown data-icon="inline-end" className="text-muted-foreground" />
        </Button>

        <ToggleGroup
          className="capsule-group studio-glass-pill"
          spacing={0}
          aria-label="输出版式"
          value={[pageSettings.layoutMode]}
          onValueChange={(next) => {
            const val = next[0] as LayoutMode | undefined;
            if (val) onUpdateSettings({ layoutMode: val });
          }}
        >
          <ToggleGroupItem value="desktop" aria-label="电脑版">
            <Monitor data-icon="inline-start" />
            <span>电脑</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="mobile-paged" aria-label="手机分页">
            <Smartphone data-icon="inline-start" />
            <span>手机分页</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="mobile-long" aria-label="手机长页">
            <ScrollText data-icon="inline-start" />
            <span>手机长页</span>
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="topbar-right">
        <Popover>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-full px-2.5 text-xs"
              />
            }
          >
            <SlidersHorizontal data-icon="inline-start" />
            <span>排版</span>
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={8} className="studio-floating w-[328px] gap-0 p-0">
            <PageSettingsPopover
              settings={pageSettings}
              activeTheme={activeTheme}
              onChange={onUpdateSettings}
              onResetTypography={onResetTypography}
            />
          </PopoverContent>
        </Popover>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-full"
                onClick={onToggleStudioTheme}
                aria-label={studioTheme === 'dark' ? '切换浅色工作台' : '切换深色工作台'}
              />
            }
          >
            {studioTheme === 'dark' ? <Sun /> : <Moon />}
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {studioTheme === 'dark' ? '浅色界面' : '深色界面'}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-full"
                onClick={onPrint}
                aria-label="打印"
              />
            }
          >
            <Printer />
          </TooltipTrigger>
          <TooltipContent side="bottom">打印</TooltipContent>
        </Tooltip>

        {exporting && (
          <span className="flex items-center gap-1.5 pr-1 text-xs text-muted-foreground whitespace-nowrap" role="status">
            <Loader2 className="spin size-3.5" />
            <span>{exportLabel}</span>
          </span>
        )}

        <div className="ml-1 inline-flex items-stretch">
          <Button
            type="button"
            size="sm"
            className="rounded-l-full rounded-r-none px-3.5 text-xs"
            disabled={exporting}
            onClick={() => onExport(pageSettings.layoutMode)}
          >
            <Download data-icon="inline-start" />
            <span>导出 PDF</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  size="icon-sm"
                  className="rounded-l-none rounded-r-full border-l border-primary-foreground/20"
                  disabled={exporting}
                  aria-label="更多导出格式"
                />
              }
            >
              <ChevronDown />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="studio-floating w-48">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => onExport('desktop')}>
                  <Monitor />
                  <span className="flex-1">电脑版 PDF</span>
                  <Badge variant="secondary" className="px-1.5 text-[10px]">
                    {pageSettings.paperSize}
                  </Badge>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport('mobile-paged')}>
                  <Smartphone />
                  <span>手机分页 PDF</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport('mobile-long')}>
                  <ScrollText />
                  <span>手机长页 PDF</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport('both')}>
                  <Layers />
                  <span>同时导出双版</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => onExport('png')}>
                  <ImageDown />
                  <span>导出长图 PNG</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};
