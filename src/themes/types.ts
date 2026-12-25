export type FooterStyle = 'dash' | 'of' | 'plain' | 'folio' | 'ornament';
export type PaperSize = 'A4' | 'B5' | 'Letter';
export type MarginPreset = 'compact' | 'normal' | 'generous';
export type LayoutMode = 'desktop' | 'mobile-paged' | 'mobile-long';
export type FontPreset = 'theme' | 'google-flex' | 'noto-sans-vf' | 'noto-serif' | 'kai-song';
export type TypeSystem = 'sans' | 'serif';

export interface PageSettings {
  layoutMode: LayoutMode;
  paperSize: PaperSize;
  marginPreset: MarginPreset;
  fontScale: number;
  fontPreset: FontPreset;
  headingWeight: number | null;
  bodyWeight: number | null;
  fontRound: number;
  inkSaver: boolean;
  pageBgColor: string | null;
  textColor: string | null;
  numberedHeadings: boolean;
  dropCap: boolean;
  cjkIndent: boolean;
  linedPaper: boolean;
  cjkSpacing: boolean;
  showHeaderFooter: boolean;
  showTitleHeader: boolean;
  twoColumn: boolean;
  footerStyle: FooterStyle;
  smartPaste: boolean;
}

export interface PdfThemeDefaults {
  numberedHeadings?: boolean;
  dropCap?: boolean;
  cjkIndent?: boolean;
  linedPaper?: boolean;
  footerStyle?: FooterStyle;
  marginPreset?: MarginPreset;
  paperSize?: PaperSize;
  fontPreset?: FontPreset;
  headingWeight?: number | null;
  bodyWeight?: number | null;
  fontRound?: number;
}

export interface PdfTheme {
  id: string;
  name: string;
  englishName: string;
  category: '极简' | '学术' | '书信' | '复古' | '杂志' | '商务' | '典籍' | '自定义';
  typeSystem: TypeSystem;
  summary: string;
  paperBg: string;
  surfaceBg: string;
  inkPrimary: string;
  inkMuted: string;
  accentPrimary: string;
  accentSecondary: string;
  ruleColor: string;
  headerFont: string;
  mermaidFont: string;
  swatchStyle: 'google-flex' | 'academic' | 'letter' | 'vintage' | 'swiss' | 'executive' | 'classic';
  css: string;
  defaults?: PdfThemeDefaults;
}

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  layoutMode: 'desktop',
  paperSize: 'A4',
  marginPreset: 'normal',
  fontScale: 1,
  fontPreset: 'theme',
  headingWeight: 280,
  bodyWeight: 350,
  fontRound: 0,
  inkSaver: false,
  pageBgColor: null,
  textColor: null,
  numberedHeadings: false,
  dropCap: false,
  cjkIndent: false,
  linedPaper: false,
  cjkSpacing: true,
  showHeaderFooter: true,
  showTitleHeader: true,
  twoColumn: false,
  footerStyle: 'plain',
  smartPaste: true,
};
