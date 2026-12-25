import type { PageSettings, PdfTheme } from './types';

export interface ColorPreset {
  id: string;
  name: string;
  tone: 'light' | 'dark';
  pageBg: string;
  textColor: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  // Light — low-saturation paper tones
  { id: 'pure-white', name: '素白', tone: 'light', pageBg: '#FFFFFF', textColor: '#1F2329' },
  { id: 'warm-ivory', name: '米宣', tone: 'light', pageBg: '#F7F4EC', textColor: '#2B2723' },
  { id: 'cool-stone', name: '灰雾', tone: 'light', pageBg: '#F2F4F6', textColor: '#24292F' },
  { id: 'muted-sage', name: '苔青', tone: 'light', pageBg: '#F1F4F0', textColor: '#232B26' },
  // Dark — calm, eye-friendly charcoal & slate tones
  { id: 'charcoal-ink', name: '墨岩', tone: 'dark', pageBg: '#1B1D21', textColor: '#DCDAD4' },
  { id: 'warm-obsidian', name: '暖夜', tone: 'dark', pageBg: '#1E1B18', textColor: '#DED7CC' },
  { id: 'muted-slate', name: '靛灰', tone: 'dark', pageBg: '#192028', textColor: '#D6DDE5' },
  { id: 'forest-smoke', name: '松烟', tone: 'dark', pageBg: '#1A221F', textColor: '#D4DDD8' },
];

export function normalizeHex(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = normalizeHex(hex) || '#000000';
  return [
    parseInt(n.slice(1, 3), 16),
    parseInt(n.slice(3, 5), 16),
    parseInt(n.slice(5, 7), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function mixHex(hexA: string, hexB: string, ratioA: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioA));
  return rgbToHex(
    r1 * t + r2 * (1 - t),
    g1 * t + g2 * (1 - t),
    b1 * t + b2 * (1 - t),
  );
}

export interface ResolvedDocumentColors {
  hasCustomColors: boolean;
  paperTone: 'light' | 'dark';
  paperBg: string;
  inkPrimary: string;
  inkMuted: string;
  ruleColor: string;
  cssVars: Record<string, string>;
}

export function resolveDocumentColors(
  theme: PdfTheme,
  settings: Pick<PageSettings, 'inkSaver' | 'pageBgColor' | 'textColor'>,
): ResolvedDocumentColors {
  const customBg = settings.inkSaver ? null : normalizeHex(settings.pageBgColor);
  const customText = normalizeHex(settings.textColor);
  const hasCustomColors = Boolean(customBg || customText);
  const paperBg = settings.inkSaver ? '#FFFFFF' : (customBg || normalizeHex(theme.paperBg) || '#FFFFFF');
  const paperTone: 'light' | 'dark' = relativeLuminance(paperBg) < 0.35 ? 'dark' : 'light';
  const inkPrimary = customText || (paperTone === 'dark' ? '#DCDAD4' : (normalizeHex(theme.inkPrimary) || '#1F2329'));

  if (!hasCustomColors) {
    return {
      hasCustomColors: false,
      paperTone,
      paperBg,
      inkPrimary: theme.inkPrimary,
      inkMuted: theme.inkMuted,
      ruleColor: theme.ruleColor,
      cssVars: {},
    };
  }

  const inkSecondary = mixHex(inkPrimary, paperBg, 0.78);
  const inkMuted = mixHex(inkPrimary, paperBg, 0.56);
  const bgSurface = mixHex(paperBg, inkPrimary, paperTone === 'dark' ? 0.92 : 0.955);
  const bgCode = mixHex(paperBg, inkPrimary, paperTone === 'dark' ? 0.89 : 0.94);
  const ruleColor = mixHex(paperBg, inkPrimary, paperTone === 'dark' ? 0.8 : 0.84);
  const ruleStrong = mixHex(inkPrimary, paperBg, 0.82);

  const liftAccent = (hex: string) =>
    paperTone === 'dark' && relativeLuminance(hex) < 0.32
      ? mixHex('#FFFFFF', hex, 0.45)
      : hex;

  const accentPrimary = liftAccent(theme.accentPrimary);
  const accentSecondary = liftAccent(theme.accentSecondary);

  const cssVars: Record<string, string> = {
    '--bg-paper': paperBg,
    '--bg-surface': bgSurface,
    '--bg-code': bgCode,
    '--ink-primary': inkPrimary,
    '--ink-secondary': inkSecondary,
    '--ink-muted': inkMuted,
    '--rule-color': ruleColor,
    '--rule-strong': ruleStrong,
    '--accent-primary': accentPrimary,
    '--accent-secondary': accentSecondary,
    '--callout-note-bg': bgSurface,
    '--callout-tip-bg': bgSurface,
    '--callout-important-bg': bgSurface,
    '--callout-warning-bg': bgSurface,
    '--callout-caution-bg': bgSurface,
    '--callout-neutral-bg': bgSurface,
  };

  if (paperTone === 'dark') {
    cssVars['--callout-note'] = liftAccent('#2c4a6e');
    cssVars['--callout-tip'] = liftAccent('#2d5a4c');
    cssVars['--callout-important'] = liftAccent('#6b5a9e');
    cssVars['--callout-warning'] = '#c9a15a';
    cssVars['--callout-caution'] = '#c97a74';
    cssVars['--callout-neutral'] = inkSecondary;
  }

  return {
    hasCustomColors: true,
    paperTone,
    paperBg,
    inkPrimary,
    inkMuted,
    ruleColor,
    cssVars,
  };
}
