import TurndownService from 'turndown';
import { gfm } from '@joplin/turndown-plugin-gfm';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
  strongDelimiter: '**',
});

turndown.use(gfm);

// Preserve KaTeX math expressions copied from web AI chat interfaces
turndown.addRule('katexAnnotation', {
  filter(node) {
    return (
      node.nodeName === 'SPAN' &&
      (node.classList.contains('katex-display') || node.classList.contains('katex'))
    );
  },
  replacement(_content, node) {
    const el = node as HTMLElement;
    const annotation = el.querySelector('annotation[encoding="application/x-tex"]');
    if (!annotation || !annotation.textContent) return _content;
    const tex = annotation.textContent.trim();
    if (el.classList.contains('katex-display')) {
      return `\n\n$$\n${tex}\n$$\n\n`;
    }
    return `$${tex}$`;
  },
});

// Preserve language label on fenced code blocks from AI chat DOM
turndown.addRule('fencedCodeWithLang', {
  filter(node) {
    return node.nodeName === 'PRE' && Boolean(node.querySelector('code'));
  },
  replacement(_content, node) {
    const codeEl = (node as HTMLElement).querySelector('code');
    if (!codeEl) return '';
    const cls = codeEl.className || '';
    const match = cls.match(/(?:language|lang)-([a-zA-Z0-9_+-]+)/);
    const lang = match ? match[1] : '';
    const text = (codeEl.textContent || '').replace(/\n$/, '');
    return `\n\n\`\`\`${lang}\n${text}\n\`\`\`\n\n`;
  },
});

const MD_HINT_REGEX = /(^|\n)(#{1,6}\s|```|>\s|\|[^|\n]+\|)|\*\*[^*\n]+\*\*|\$\$[\s\S]+?\$\$/m;
const RICH_HTML_TAG_REGEX = /<(h[1-6]|table|pre|ul|ol|blockquote|strong|b|em|code|hr)\b/i;

export interface SmartPasteResult {
  text: string;
  converted: boolean;
  plainFallback: string;
}

export function resolveSmartPaste(
  plainText: string,
  htmlText: string,
  enabled: boolean,
): SmartPasteResult {
  if (!enabled || !htmlText || !RICH_HTML_TAG_REGEX.test(htmlText)) {
    return { text: plainText, converted: false, plainFallback: plainText };
  }

  // If plain text already contains Markdown syntax, trust plain text verbatim
  if (MD_HINT_REGEX.test(plainText)) {
    return { text: plainText, converted: false, plainFallback: plainText };
  }

  try {
    const markdown = turndown
      .turndown(htmlText)
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!markdown || markdown === plainText.trim()) {
      return { text: plainText, converted: false, plainFallback: plainText };
    }
    return { text: markdown, converted: true, plainFallback: plainText };
  } catch {
    return { text: plainText, converted: false, plainFallback: plainText };
  }
}
