import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  COLOR_PRESETS,
  normalizeHex,
  relativeLuminance,
  resolveDocumentColors,
} from '../themes/colorPresets';
import type {
  FontPreset,
  FooterStyle,
  MarginPreset,
  PageSettings,
  PaperSize,
  PdfTheme,
} from '../themes/types';

interface PageSettingsPopoverProps {
  settings: PageSettings;
  activeTheme: PdfTheme;
  onChange: (patch: Partial<PageSettings>) => void;
  onResetTypography: () => void;
}

const FONT_PRESETS: Array<{ value: FontPreset; label: string }> = [
  { value: 'theme', label: '跟随风格' },
  { value: 'google-flex', label: 'Google Sans Flex' },
  { value: 'noto-sans-vf', label: '思源黑体' },
  { value: 'noto-serif', label: '思源宋体' },
  { value: 'kai-song', label: '楷体' },
];

const HEADING_WEIGHTS = [200, 300, 400, 600, 750];
const BODY_WEIGHTS = [240, 300, 360, 400, 500];

const PAPER_OPTIONS: PaperSize[] = ['A4', 'B5', 'Letter'];
const MARGIN_OPTIONS: Array<{ value: MarginPreset; label: string }> = [
  { value: 'compact', label: '紧凑' },
  { value: 'normal', label: '标准' },
  { value: 'generous', label: '宽阔' },
];

const FOOTER_OPTIONS: Array<{ value: FooterStyle; label: string }> = [
  { value: 'plain', label: '1' },
  { value: 'dash', label: '— 1 —' },
  { value: 'of', label: '1 / N' },
  { value: 'ornament', label: '· 1 ·' },
  { value: 'folio', label: 'FOLIO 1' },
];

function firstSliderValue(v: number | readonly number[]): number {
  return Array.isArray(v) ? Number(v[0]) : Number(v);
}

export const PageSettingsPopover: React.FC<PageSettingsPopoverProps> = ({
  settings,
  activeTheme,
  onChange,
  onResetTypography,
}) => {
  const isDesktop = settings.layoutMode === 'desktop';
  const resolvedColors = resolveDocumentColors(activeTheme, settings);
  const lightPresets = COLOR_PRESETS.filter((p) => p.tone === 'light');
  const darkPresets = COLOR_PRESETS.filter((p) => p.tone === 'dark');
  const normBg = normalizeHex(settings.pageBgColor);
  const normText = normalizeHex(settings.textColor);
  const hasCustomColor = Boolean(normBg || normText);

  const headingDisplay = settings.headingWeight ?? '默认';
  const headingSliderVal = settings.headingWeight ?? (activeTheme.defaults?.headingWeight ?? 600);
  const bodyDisplay = settings.bodyWeight ?? '默认';
  const bodySliderVal = settings.bodyWeight ?? (activeTheme.defaults?.bodyWeight ?? 400);

  const renderPresetBtn = (preset: (typeof COLOR_PRESETS)[number]) => {
    const isActive =
      !settings.inkSaver &&
      normBg === preset.pageBg.toUpperCase() &&
      normText === preset.textColor.toUpperCase();
    return (
      <button
        key={preset.id}
        type="button"
        className={cn('color-preset-btn', isActive && 'is-active')}
        onClick={() =>
          onChange({
            pageBgColor: preset.pageBg,
            textColor: preset.textColor,
            inkSaver: false,
          })
        }
        title={`${preset.name}（${preset.pageBg} / ${preset.textColor}）`}
      >
        <span
          className="color-preset-swatch"
          style={{
            background: preset.pageBg,
            color: preset.textColor,
          }}
        >
          Aa
        </span>
        <span className="color-preset-name">{preset.name}</span>
      </button>
    );
  };

  return (
    <Tabs defaultValue="font" className="gap-0">
      <div className="px-3 pt-2.5 pb-2">
        <TabsList className="grid w-full grid-cols-3 rounded-full">
          <TabsTrigger value="font" className="rounded-full text-xs">
            字体
          </TabsTrigger>
          <TabsTrigger value="color" className="rounded-full text-xs">
            色彩
          </TabsTrigger>
          <TabsTrigger value="page" className="rounded-full text-xs">
            页面
          </TabsTrigger>
        </TabsList>
      </div>

      <Separator />

      <div className="max-h-[70vh] overflow-y-auto p-3.5">
        <TabsContent value="font" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">字体</span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="rounded-full"
                onClick={onResetTypography}
              >
                <RotateCcw data-icon="inline-start" />
                <span>重置</span>
              </Button>
            </div>
            <ToggleGroup
              className="chip-toggle-group"
              spacing={0}
              aria-label="字体预设"
              value={[settings.fontPreset]}
              onValueChange={(next) => {
                const val = next[0] as FontPreset | undefined;
                if (val) onChange({ fontPreset: val });
              }}
            >
              {FONT_PRESETS.map((preset) => (
                <ToggleGroupItem key={preset.value} value={preset.value}>
                  {preset.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">标题字重</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {headingDisplay}
              </span>
            </div>
            <Slider
              min={100}
              max={900}
              step={1}
              value={[headingSliderVal]}
              onValueChange={(v) => onChange({ headingWeight: firstSliderValue(v) })}
            />
            <ToggleGroup
              className="chip-toggle-group"
              spacing={0}
              aria-label="标题字重快捷值"
              value={settings.headingWeight !== null ? [String(settings.headingWeight)] : []}
              onValueChange={(next) => {
                const val = next[0];
                if (val) onChange({ headingWeight: Number(val) });
              }}
            >
              {HEADING_WEIGHTS.map((w) => (
                <ToggleGroupItem key={w} value={String(w)} className="tabular-nums">
                  {w}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">正文字重</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {bodyDisplay}
              </span>
            </div>
            <Slider
              min={100}
              max={900}
              step={1}
              value={[bodySliderVal]}
              onValueChange={(v) => onChange({ bodyWeight: firstSliderValue(v) })}
            />
            <ToggleGroup
              className="chip-toggle-group"
              spacing={0}
              aria-label="正文字重快捷值"
              value={settings.bodyWeight !== null ? [String(settings.bodyWeight)] : []}
              onValueChange={(next) => {
                const val = next[0];
                if (val) onChange({ bodyWeight: Number(val) });
              }}
            >
              {BODY_WEIGHTS.map((w) => (
                <ToggleGroupItem key={w} value={String(w)} className="tabular-nums">
                  {w}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">字形圆角</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {settings.fontRound}
              </span>
            </div>
            <Slider
              min={0}
              max={100}
              step={1}
              value={[settings.fontRound]}
              onValueChange={(v) => onChange({ fontRound: firstSliderValue(v) })}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">字号</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {Math.round(settings.fontScale * 100)}%
              </span>
            </div>
            <Slider
              min={0.85}
              max={1.25}
              step={0.01}
              value={[settings.fontScale]}
              onValueChange={(v) => onChange({ fontScale: firstSliderValue(v) })}
            />
          </div>
        </TabsContent>

        <TabsContent value="color" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">推荐配色</span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="rounded-full"
                disabled={!hasCustomColor}
                onClick={() => onChange({ pageBgColor: null, textColor: null })}
              >
                <RotateCcw data-icon="inline-start" />
                <span>跟随风格</span>
              </Button>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-muted-foreground">浅色</span>
              <div className="color-preset-grid">{lightPresets.map(renderPresetBtn)}</div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-muted-foreground">深色</span>
              <div className="color-preset-grid">{darkPresets.map(renderPresetBtn)}</div>
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-foreground">自定义</span>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between gap-1.5 rounded-xl border border-border bg-muted/40 px-2 py-1.5">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2" title="自定义页面背景色">
                  <input
                    type="color"
                    className="color-swatch-input"
                    value={resolvedColors.paperBg}
                    onChange={(e) =>
                      onChange({
                        pageBgColor: e.target.value.toUpperCase(),
                        inkSaver: false,
                      })
                    }
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[11px] font-medium leading-tight text-foreground">页面</span>
                    <span className="font-mono text-[10px] leading-tight text-muted-foreground">
                      {resolvedColors.paperBg}
                    </span>
                  </span>
                </label>
                {normBg && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="size-5 rounded-full text-muted-foreground"
                    aria-label="恢复默认页面色"
                    onClick={() => onChange({ pageBgColor: null })}
                  >
                    <X />
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between gap-1.5 rounded-xl border border-border bg-muted/40 px-2 py-1.5">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2" title="自定义文字颜色">
                  <input
                    type="color"
                    className="color-swatch-input"
                    value={resolvedColors.inkPrimary}
                    onChange={(e) => onChange({ textColor: e.target.value.toUpperCase() })}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[11px] font-medium leading-tight text-foreground">文字</span>
                    <span className="font-mono text-[10px] leading-tight text-muted-foreground">
                      {resolvedColors.inkPrimary}
                    </span>
                  </span>
                </label>
                {normText && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="size-5 rounded-full text-muted-foreground"
                    aria-label="恢复默认文字色"
                    onClick={() => onChange({ textColor: null })}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="page" className="flex flex-col gap-4">
          {isDesktop && (
            <>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-foreground">纸张</span>
                <ToggleGroup
                  className="chip-toggle-group"
                  spacing={0}
                  aria-label="纸张大小"
                  value={[settings.paperSize]}
                  onValueChange={(next) => {
                    const val = next[0] as PaperSize | undefined;
                    if (val) onChange({ paperSize: val });
                  }}
                >
                  {PAPER_OPTIONS.map((p) => (
                    <ToggleGroupItem key={p} value={p}>
                      {p}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-foreground">页边距</span>
                <ToggleGroup
                  className="chip-toggle-group"
                  spacing={0}
                  aria-label="页边距"
                  value={[settings.marginPreset]}
                  onValueChange={(next) => {
                    const val = next[0] as MarginPreset | undefined;
                    if (val) onChange({ marginPreset: val });
                  }}
                >
                  {MARGIN_OPTIONS.map((m) => (
                    <ToggleGroupItem key={m.value} value={m.value}>
                      {m.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            </>
          )}

          {settings.layoutMode !== 'mobile-long' && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-foreground">页码样式</span>
              <ToggleGroup
                className="chip-toggle-group"
                spacing={0}
                aria-label="页码样式"
                value={[settings.footerStyle]}
                onValueChange={(next) => {
                  const val = next[0] as FooterStyle | undefined;
                  if (val) onChange({ footerStyle: val });
                }}
              >
                {FOOTER_OPTIONS.map((f) => (
                  <ToggleGroupItem key={f.value} value={f.value}>
                    {f.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-medium text-foreground">细节</span>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>白底省墨</span>
                <Switch
                  size="sm"
                  checked={settings.inkSaver}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      onChange({
                        inkSaver: true,
                        pageBgColor: null,
                        ...(settings.textColor && relativeLuminance(settings.textColor) > 0.5
                          ? { textColor: null }
                          : {}),
                      });
                    } else {
                      onChange({ inkSaver: false });
                    }
                  }}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>页眉页码</span>
                <Switch
                  size="sm"
                  checked={settings.showHeaderFooter}
                  onCheckedChange={(checked) => onChange({ showHeaderFooter: checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>章节编号</span>
                <Switch
                  size="sm"
                  checked={settings.numberedHeadings}
                  onCheckedChange={(checked) => onChange({ numberedHeadings: checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>首字下沉</span>
                <Switch
                  size="sm"
                  checked={settings.dropCap}
                  onCheckedChange={(checked) => onChange({ dropCap: checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>段首缩进</span>
                <Switch
                  size="sm"
                  checked={settings.cjkIndent}
                  onCheckedChange={(checked) => onChange({ cjkIndent: checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>信纸横线</span>
                <Switch
                  size="sm"
                  checked={settings.linedPaper}
                  onCheckedChange={(checked) => onChange({ linedPaper: checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                <span>中西文空格</span>
                <Switch
                  size="sm"
                  checked={settings.cjkSpacing}
                  onCheckedChange={(checked) => onChange({ cjkSpacing: checked })}
                />
              </label>

              {isDesktop && (
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground/85 hover:text-foreground">
                  <span>双栏</span>
                  <Switch
                    size="sm"
                    checked={settings.twoColumn}
                    onCheckedChange={(checked) => onChange({ twoColumn: checked })}
                  />
                </label>
              )}
            </div>
          </div>
        </TabsContent>
      </div>
    </Tabs>
  );
};
