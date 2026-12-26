import React, { useRef } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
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
        className={cn('theme-card', isActive && 'is-active')}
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
        <div className="p-2.5">
          <div className="text-[12.5px] font-semibold text-card-foreground">{theme.name}</div>
          <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{theme.summary}</div>
        </div>
      </button>
    );
  };

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent
        side="right"
        className="studio-floating flex w-[420px] flex-col gap-0 p-0 sm:max-w-[420px]"
      >
        <SheetHeader className="px-4 py-3.5 pr-12">
          <SheetTitle className="text-sm font-semibold">风格</SheetTitle>
          <SheetDescription className="sr-only">选择排版风格或添加自定义 CSS 样式</SheetDescription>
        </SheetHeader>

        <Separator />

        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-5 p-4 pb-6">
            {sansThemes.length > 0 && (
              <section className="flex flex-col gap-2.5" aria-label="无衬线风格">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground">无衬线</span>
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px] tabular-nums">
                    {sansThemes.length}
                  </Badge>
                </div>
                <div className="theme-grid">{sansThemes.map(renderThemeCard)}</div>
              </section>
            )}

            {serifThemes.length > 0 && (
              <section className="flex flex-col gap-2.5" aria-label="有衬线风格">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground">有衬线</span>
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px] tabular-nums">
                    {serifThemes.length}
                  </Badge>
                </div>
                <div className="theme-grid">{serifThemes.map(renderThemeCard)}</div>
              </section>
            )}

            <Separator />

            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">自定义 CSS</span>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".css,text/css"
                    hidden
                    onChange={handleImportCss}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="rounded-full"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload data-icon="inline-start" />
                    <span>导入</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="rounded-full"
                    disabled={!customCss}
                    onClick={() => onCustomCssChange('')}
                  >
                    <RotateCcw data-icon="inline-start" />
                    <span>清空</span>
                  </Button>
                </div>
              </div>
              <Textarea
                className="min-h-32 resize-y rounded-xl font-mono text-[11.5px] leading-relaxed"
                value={customCss}
                onChange={(e) => onCustomCssChange(e.target.value)}
                placeholder={`.pdf-document {\n  --accent-primary: #1d4ed8;\n}`}
                spellCheck={false}
              />
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};
