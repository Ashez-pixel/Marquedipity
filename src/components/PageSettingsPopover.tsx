import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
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
  { value: 'google-flex', label: 'Google Flex 无级' },
  { value: 'noto-sans-vf', label: '思源黑体可变' },
  { value: 'noto-serif', label: '思源宋体' },
  { value: 'kai-song', label: '楷宋书卷' },
];

const HEADING_WEIGHT_PRESETS = [
  { label: '极细 200', value: 200 },
  { label: '细体 300', value: 300 },
  { label: '常规 400', value: 400 },
  { label: '半粗 600', value: 600 },
  { label: '粗体 750', value: 750 },
];

const BODY_WEIGHT_PRESETS = [
  { label: '极细 240', value: 240 },
  { label: '细体 300', value: 300 },
  { label: '轻常规 350', value: 350 },
  { label: '常规 400', value: 400 },
  { label: '中等 500', value: 500 },
];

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

export const PageSettingsPopover: React.FC<PageSettingsPopoverProps> = ({
  settings,
  activeTheme,
  onChange,
  onResetTypography,
}) => {
  const [tab, setTab] = useState<'font' | 'page'>('font');
  const isDesktop = settings.layoutMode === 'desktop';

  const headingDisplay = settings.headingWeight ?? '默认';
  const headingSliderVal = settings.headingWeight ?? (activeTheme.defaults?.headingWeight ?? 600);
  const bodyDisplay = settings.bodyWeight ?? '默认';
  const bodySliderVal = settings.bodyWeight ?? (activeTheme.defaults?.bodyWeight ?? 400);

  return (
    <div className="settings-popover" role="dialog" aria-label="排版与字重设置">
      <div className="popover-tabs">
        <button
          type="button"
          className={`popover-tab${tab === 'font' ? ' is-active' : ''}`}
          onClick={() => setTab('font')}
        >
          字体与字重
        </button>
        <button
          type="button"
          className={`popover-tab${tab === 'page' ? ' is-active' : ''}`}
          onClick={() => setTab('page')}
        >
          页面与开关
        </button>
      </div>

      {tab === 'font' ? (
        <div className="popover-body">
          <div className="setting-row">
            <div className="setting-label-row">
              <span>字体方案</span>
              <button type="button" className="ui-btn ui-btn-ghost" style={{ height: 22, padding: '0 6px', fontSize: 11 }} onClick={onResetTypography}>
                <RotateCcw size={11} />
                <span>恢复默认</span>
              </button>
            </div>
            <div className="chip-grid">
              {FONT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  className={`chip-btn${settings.fontPreset === preset.value ? ' is-active' : ''}`}
                  onClick={() => onChange({ fontPreset: preset.value })}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>标题字重（无级）</span>
              <span className="setting-val">{headingDisplay}</span>
            </div>
            <input
              type="range"
              className="ui-range"
              min={100}
              max={900}
              step={1}
              value={headingSliderVal}
              onChange={(e) => onChange({ headingWeight: Number(e.target.value) })}
            />
            <div className="chip-grid">
              {HEADING_WEIGHT_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={`chip-btn${settings.headingWeight === p.value ? ' is-active' : ''}`}
                  onClick={() => onChange({ headingWeight: p.value })}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>正文字重（无级）</span>
              <span className="setting-val">{bodyDisplay}</span>
            </div>
            <input
              type="range"
              className="ui-range"
              min={100}
              max={900}
              step={1}
              value={bodySliderVal}
              onChange={(e) => onChange({ bodyWeight: Number(e.target.value) })}
            />
            <div className="chip-grid">
              {BODY_WEIGHT_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={`chip-btn${settings.bodyWeight === p.value ? ' is-active' : ''}`}
                  onClick={() => onChange({ bodyWeight: p.value })}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>字形圆润度（ROND）</span>
              <span className="setting-val">{settings.fontRound}</span>
            </div>
            <input
              type="range"
              className="ui-range"
              min={0}
              max={100}
              step={1}
              value={settings.fontRound}
              onChange={(e) => onChange({ fontRound: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>字号缩放</span>
              <span className="setting-val">{Math.round(settings.fontScale * 100)}%</span>
            </div>
            <input
              type="range"
              className="ui-range"
              min={0.85}
              max={1.25}
              step={0.01}
              value={settings.fontScale}
              onChange={(e) => onChange({ fontScale: Number(e.target.value) })}
            />
          </div>
        </div>
      ) : (
        <div className="popover-body">
          {isDesktop && (
            <>
              <div className="setting-row">
                <div className="setting-label-row">
                  <span>纸张尺寸</span>
                </div>
                <div className="chip-grid">
                  {PAPER_OPTIONS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`chip-btn${settings.paperSize === p ? ' is-active' : ''}`}
                      onClick={() => onChange({ paperSize: p })}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-label-row">
                  <span>页边距</span>
                </div>
                <div className="chip-grid">
                  {MARGIN_OPTIONS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      className={`chip-btn${settings.marginPreset === m.value ? ' is-active' : ''}`}
                      onClick={() => onChange({ marginPreset: m.value })}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {settings.layoutMode !== 'mobile-long' && (
            <div className="setting-row">
              <div className="setting-label-row">
                <span>页码样式</span>
              </div>
              <div className="chip-grid">
                {FOOTER_OPTIONS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    className={`chip-btn${settings.footerStyle === f.value ? ' is-active' : ''}`}
                    onClick={() => onChange({ footerStyle: f.value })}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="setting-row">
            <div className="setting-label-row">
              <span>排印选项</span>
            </div>
            <div className="toggle-grid">
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.inkSaver}
                  onChange={(e) => onChange({ inkSaver: e.target.checked })}
                />
                <span>省墨白底</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.showHeaderFooter}
                  onChange={(e) => onChange({ showHeaderFooter: e.target.checked })}
                />
                <span>页眉页脚</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.numberedHeadings}
                  onChange={(e) => onChange({ numberedHeadings: e.target.checked })}
                />
                <span>章节编号</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.dropCap}
                  onChange={(e) => onChange({ dropCap: e.target.checked })}
                />
                <span>首字下沉</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.cjkIndent}
                  onChange={(e) => onChange({ cjkIndent: e.target.checked })}
                />
                <span>段首缩进</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.linedPaper}
                  onChange={(e) => onChange({ linedPaper: e.target.checked })}
                />
                <span>信纸横线</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.cjkSpacing}
                  onChange={(e) => onChange({ cjkSpacing: e.target.checked })}
                />
                <span>中西文空格</span>
              </label>
              {isDesktop && (
                <label className="switch-item">
                  <input
                    type="checkbox"
                    checked={settings.twoColumn}
                    onChange={(e) => onChange({ twoColumn: e.target.checked })}
                  />
                  <span>双栏排布</span>
                </label>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
