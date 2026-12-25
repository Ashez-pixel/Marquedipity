import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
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

export const PageSettingsPopover: React.FC<PageSettingsPopoverProps> = ({
  settings,
  activeTheme,
  onChange,
  onResetTypography,
}) => {
  const [tab, setTab] = useState<'font' | 'color' | 'page'>('font');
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
        className={`color-preset-btn${isActive ? ' is-active' : ''}`}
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
    <div className="settings-popover" role="dialog" aria-label="排版设置">
      <div className="popover-tabs">
        <button
          type="button"
          className={`popover-tab${tab === 'font' ? ' is-active' : ''}`}
          onClick={() => setTab('font')}
        >
          字体
        </button>
        <button
          type="button"
          className={`popover-tab${tab === 'color' ? ' is-active' : ''}`}
          onClick={() => setTab('color')}
        >
          色彩
        </button>
        <button
          type="button"
          className={`popover-tab${tab === 'page' ? ' is-active' : ''}`}
          onClick={() => setTab('page')}
        >
          页面
        </button>
      </div>

      {tab === 'font' ? (
        <div className="popover-body">
          <div className="setting-row">
            <div className="setting-label-row">
              <span>字体</span>
              <button
                type="button"
                className="ui-btn ui-btn-ghost"
                style={{ height: 22, padding: '0 5px', fontSize: 11 }}
                onClick={onResetTypography}
              >
                <RotateCcw size={11} />
                <span>重置</span>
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
              <span>标题字重</span>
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
              {HEADING_WEIGHTS.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`chip-btn${settings.headingWeight === w ? ' is-active' : ''}`}
                  onClick={() => onChange({ headingWeight: w })}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>正文字重</span>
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
              {BODY_WEIGHTS.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`chip-btn${settings.bodyWeight === w ? ' is-active' : ''}`}
                  onClick={() => onChange({ bodyWeight: w })}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>字形圆角</span>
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
              <span>字号</span>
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
      ) : tab === 'color' ? (
        <div className="popover-body">
          <div className="setting-row">
            <div className="setting-label-row">
              <span>推荐配色</span>
              <button
                type="button"
                className="ui-btn ui-btn-ghost"
                style={{ height: 22, padding: '0 5px', fontSize: 11 }}
                disabled={!hasCustomColor}
                onClick={() => onChange({ pageBgColor: null, textColor: null })}
              >
                <RotateCcw size={11} />
                <span>跟随风格</span>
              </button>
            </div>

            <div className="color-preset-group">
              <span className="color-group-label">浅色</span>
              <div className="color-preset-grid">{lightPresets.map(renderPresetBtn)}</div>
            </div>

            <div className="color-preset-group">
              <span className="color-group-label">深色</span>
              <div className="color-preset-grid">{darkPresets.map(renderPresetBtn)}</div>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label-row">
              <span>自定义</span>
            </div>
            <div className="custom-color-grid">
              <div className="custom-color-field">
                <label className="color-swatch-label" title="自定义页面背景色">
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
                  <span className="color-field-meta">
                    <span className="color-field-title">页面</span>
                    <span className="color-hex-text">{resolvedColors.paperBg}</span>
                  </span>
                </label>
                {normBg && (
                  <button
                    type="button"
                    className="color-clear-btn"
                    aria-label="恢复默认页面色"
                    onClick={() => onChange({ pageBgColor: null })}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>

              <div className="custom-color-field">
                <label className="color-swatch-label" title="自定义文字颜色">
                  <input
                    type="color"
                    className="color-swatch-input"
                    value={resolvedColors.inkPrimary}
                    onChange={(e) =>
                      onChange({ textColor: e.target.value.toUpperCase() })
                    }
                  />
                  <span className="color-field-meta">
                    <span className="color-field-title">文字</span>
                    <span className="color-hex-text">{resolvedColors.inkPrimary}</span>
                  </span>
                </label>
                {normText && (
                  <button
                    type="button"
                    className="color-clear-btn"
                    aria-label="恢复默认文字色"
                    onClick={() => onChange({ textColor: null })}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="popover-body">
          {isDesktop && (
            <>
              <div className="setting-row">
                <div className="setting-label-row">
                  <span>纸张</span>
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
              <span>细节</span>
            </div>
            <div className="toggle-grid">
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.inkSaver}
                  onChange={(e) => {
                    const next = e.target.checked;
                    if (next) {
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
                <span>白底省墨</span>
              </label>
              <label className="switch-item">
                <input
                  type="checkbox"
                  checked={settings.showHeaderFooter}
                  onChange={(e) => onChange({ showHeaderFooter: e.target.checked })}
                />
                <span>页眉页码</span>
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
                  <span>双栏</span>
                </label>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
