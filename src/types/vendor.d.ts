declare module 'markdown-it-footnote';
declare module 'markdown-it-mark';
declare module 'markdown-it-sub';
declare module 'markdown-it-sup';
declare module 'markdown-it-deflist';
declare module 'markdown-it-container';
declare module 'markdown-it-task-lists';
declare module '@joplin/turndown-plugin-gfm';
declare module 'katex/contrib/mhchem';
declare module '*.css?raw' {
  const css: string;
  export default css;
}

interface MarquedipityDesktopSaveResult {
  canceled: boolean;
  filePath?: string;
  fileName?: string;
}

interface MarquedipityDesktopSaveBothResult {
  canceled: boolean;
  dirPath?: string;
  files?: string[];
}

interface MarquedipityDesktopBridge {
  isDesktop: true;
  platform: string;
  isFrameless?: boolean;
  savePdf: (payload: Record<string, unknown>) => Promise<MarquedipityDesktopSaveResult>;
  saveBothPdfs: (payload: Record<string, unknown>) => Promise<MarquedipityDesktopSaveBothResult>;
  savePng: (payload: Record<string, unknown>) => Promise<MarquedipityDesktopSaveResult>;
  showInFolder: (targetPath: string) => Promise<void>;
  setStudioTheme?: (theme: 'light' | 'dark') => void;
}

interface Window {
  marquedipityDesktop?: MarquedipityDesktopBridge;
}
