import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import mark from 'markdown-it-mark';
import sub from 'markdown-it-sub';
import sup from 'markdown-it-sup';
import deflist from 'markdown-it-deflist';
import container from 'markdown-it-container';
import taskLists from 'markdown-it-task-lists';
import katex from 'katex';
import 'katex/contrib/mhchem';
import hljs from 'highlight.js';

const CALLOUT_TYPES = new Set([
  'note',
  'tip',
  'important',
  'warning',
  'caution',
  'info',
  'success',
  'abstract',
  'summary',
  'quote',
  'example',
  'question',
  'bug',
  'theorem',
  'proof',
]);

const CALLOUT_LABELS: Record<string, string> = {
  note: '说明',
  tip: '提示',
  important: '重要',
  warning: '注意',
  caution: '警告',
  info: '信息',
  success: '完成',
  abstract: '摘要',
  summary: '总结',
  quote: '引述',
  example: '示例',
  question: '问题',
  bug: '缺陷',
  theorem: '定理',
  proof: '证明',
};

const CALLOUT_ICONS: Record<string, string> = {
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
  abstract: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
  summary: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
  tip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.3h6c0-1 .3-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>',
  success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>',
  important: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/></svg>',
  question: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/></svg>',
  warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  caution: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><path d="M12 8v4M12 16h.01"/></svg>',
  bug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="14" x="8" y="6" rx="4"/><path d="m19 7-3 2M5 7l3 2M19 19l-3-2M5 19l3-2M20 13h-4M4 13h4M10 4l1 2M14 4l-1 2"/></svg>',
  quote: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.75-2-2-2H4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h4"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.75-2-2-2h-4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h4"/></svg>',
  example: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  theorem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
  proof: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
};

function normalizeCalloutType(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower === 'tldr') return 'abstract';
  if (lower === 'check' || lower === 'done') return 'success';
  if (lower === 'cite') return 'quote';
  if (lower === 'help' || lower === 'faq') return 'question';
  if (lower === 'danger' || lower === 'error' || lower === 'fail') return 'caution';
  if (lower === 'definition' || lower === 'lemma' || lower === 'corollary') return 'theorem';
  return CALLOUT_TYPES.has(lower) ? lower : 'note';
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderKatexSafe(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: true,
    });
  } catch {
    return `<code>${escapeHtml(tex)}</code>`;
  }
}

/**
 * Normalizes AI-output LaTeX delimiters (\( ... \), \[ ... \]) outside code blocks
 * and manual pagebreaks (---pagebreak---, \newpage, <!-- pagebreak -->).
 */
function preprocessMarkdown(src: string): string {
  const normalized = src.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const out: string[] = [];
  let fenceLen = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const markerLen = fenceMatch[1].length;
      if (fenceLen === 0) {
        fenceLen = markerLen;
      } else if (markerLen >= fenceLen && line.trim().match(/^[`~]+$/)) {
        fenceLen = 0;
      }
      out.push(line);
      continue;
    }

    if (fenceLen > 0) {
      out.push(line);
      continue;
    }

    // Manual page break markers
    if (/^\s*(?:---pagebreak---|===pagebreak===|\\newpage|\\pagebreak|<!--\s*pagebreak\s*-->)\s*$/i.test(line)) {
      out.push('\n<div class="page-break" data-label="分页符"></div>\n');
      continue;
    }

    out.push(line);
  }

  // Convert \[ ... \] and \( ... \) outside code spans and fenced code blocks
  const joined = out.join('\n');
  const tokenRegex = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g;
  const parts = joined.split(tokenRegex);
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1) continue; // code block or inline code
    parts[i] = parts[i]
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, inner: string) => `\n$$\n${inner.trim()}\n$$\n`)
      .replace(/\\\((.+?)\\\)/g, (_, inner: string) => `$${inner.trim()}$`);
  }
  return parts.join('');
}

/** KaTeX block & inline rules for markdown-it */
function katexPlugin(md: MarkdownIt) {
  // Block rule: $$ ... $$
  md.block.ruler.before('fence', 'math_block', (state, startLine, endLine, silent) => {
    const startPos = state.bMarks[startLine] + state.tShift[startLine];
    const maxPos = state.eMarks[startLine];
    if (startPos + 2 > maxPos) return false;
    if (state.src.slice(startPos, startPos + 2) !== '$$') return false;

    let nextLine = startLine;
    let firstLineRest = state.src.slice(startPos + 2, maxPos);

    // Single-line $$ expr $$
    if (firstLineRest.trim().endsWith('$$') && firstLineRest.trim().length > 2) {
      if (silent) return true;
      const content = firstLineRest.trim().slice(0, -2).trim();
      const token = state.push('math_block', 'math', 0);
      token.block = true;
      token.content = content;
      token.map = [startLine, startLine + 1];
      state.line = startLine + 1;
      return true;
    }

    let found = false;
    let lastLine = '';
    while (++nextLine < endLine) {
      const pos = state.bMarks[nextLine] + state.tShift[nextLine];
      const max = state.eMarks[nextLine];
      if (pos < max && state.tShift[nextLine] < state.blkIndent) break;
      const lineText = state.src.slice(pos, max);
      if (lineText.trim().endsWith('$$')) {
        lastLine = lineText.trim().slice(0, -2);
        found = true;
        break;
      }
    }

    if (!found) return false;
    if (silent) return true;

    const middle = state.getLines(startLine + 1, nextLine, state.tShift[startLine], true);
    const content = [firstLineRest, middle, lastLine].filter(Boolean).join('\n').trim();
    const token = state.push('math_block', 'math', 0);
    token.block = true;
    token.content = content;
    token.map = [startLine, nextLine + 1];
    state.line = nextLine + 1;
    return true;
  });

  // Inline rule: $...$ (avoids matching currency like $100)
  md.inline.ruler.after('escape', 'math_inline', (state, silent) => {
    const start = state.pos;
    if (state.src.charCodeAt(start) !== 0x24 /* $ */) return false;
    if (state.src.charCodeAt(start + 1) === 0x24) return false;

    const nextChar = state.src.charCodeAt(start + 1);
    if (!nextChar || nextChar === 0x20 || nextChar === 0x09 || nextChar === 0x0a) return false;

    let pos = start + 1;
    while (pos < state.posMax) {
      if (state.src.charCodeAt(pos) === 0x5c /* \ */) {
        pos += 2;
        continue;
      }
      if (state.src.charCodeAt(pos) === 0x24 /* $ */) {
        const prevChar = state.src.charCodeAt(pos - 1);
        const afterChar = state.src.charCodeAt(pos + 1);
        // Reject trailing space before closing $ or digit right after closing $
        if (prevChar === 0x20 || prevChar === 0x09 || prevChar === 0x0a) {
          return false;
        }
        if (afterChar >= 0x30 && afterChar <= 0x39) {
          return false;
        }
        const raw = state.src.slice(start + 1, pos);
        if (!raw.trim()) return false;
        // Skip likely currency pair like $50 - $60
        if (/^\d+(?:[.,]\d+)?\s*[–-]\s*$/.test(raw)) return false;

        if (!silent) {
          const token = state.push('math_inline', 'math', 0);
          token.content = raw;
        }
        state.pos = pos + 1;
        return true;
      }
      pos++;
    }
    return false;
  });

  md.renderer.rules.math_block = (tokens, idx) =>
    `<div class="katex-display">${renderKatexSafe(tokens[idx].content, true)}</div>\n`;
  md.renderer.rules.math_inline = (tokens, idx) =>
    renderKatexSafe(tokens[idx].content, false);
}

/** Inline badge gadget: [badge:文本] or [badge:文本|blue|green|amber|red|gray] */
function badgePlugin(md: MarkdownIt) {
  md.inline.ruler.after('emphasis', 'gadget_badge', (state, silent) => {
    const start = state.pos;
    if (!state.src.startsWith('[badge:', start)) return false;
    const end = state.src.indexOf(']', start + 7);
    if (end === -1) return false;
    const inner = state.src.slice(start + 7, end).trim();
    if (!inner || inner.includes('\n')) return false;

    if (!silent) {
      const [label, toneRaw] = inner.split('|').map((s) => s.trim());
      const allowed = new Set(['blue', 'green', 'amber', 'red', 'gray']);
      const tone = allowed.has((toneRaw || '').toLowerCase())
        ? toneRaw.toLowerCase()
        : 'default';
      const token = state.push('html_inline', '', 0);
      token.content = `<span class="gadget-badge badge-${tone}">${escapeHtml(label)}</span>`;
    }
    state.pos = end + 1;
    return true;
  });
}

/** Transform GitHub/Obsidian blockquotes (> [!NOTE] Title) into rich callout boxes */
function calloutPlugin(md: MarkdownIt) {
  md.core.ruler.after('block', 'github_obsidian_callouts', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'blockquote_open') continue;

      // Find matching close token
      let depth = 1;
      let closeIdx = i + 1;
      while (closeIdx < tokens.length && depth > 0) {
        if (tokens[closeIdx].type === 'blockquote_open') depth++;
        else if (tokens[closeIdx].type === 'blockquote_close') depth--;
        closeIdx++;
      }
      closeIdx--;

      const firstP = tokens[i + 1];
      const firstInline = tokens[i + 2];
      if (!firstP || firstP.type !== 'paragraph_open' || !firstInline || firstInline.type !== 'inline') {
        continue;
      }

      const rawText = firstInline.content;
      const match = rawText.match(/^\[!([A-Za-z]+)\][+-]?(?:[ \t]+([^\n]*))?(?:\n|$)/);
      if (!match) continue;

      const type = normalizeCalloutType(match[1]);
      const customTitle = (match[2] || '').trim();
      const title = customTitle || CALLOUT_LABELS[type] || match[1].toUpperCase();
      const iconSvg = CALLOUT_ICONS[type] || CALLOUT_ICONS.note;

      // Replace blockquote tokens with callout wrapper
      const openCallout = new state.Token('html_block', '', 0);
      openCallout.content = `<div class="callout callout-${type}"><div class="callout-title"><span class="callout-icon">${iconSvg}</span><span>${escapeHtml(title)}</span></div><div class="callout-body">\n`;

      const closeCallout = new state.Token('html_block', '', 0);
      closeCallout.content = `\n</div></div>\n`;

      tokens[i] = openCallout;
      tokens[closeIdx] = closeCallout;

      // Strip [!TYPE] header line from the first paragraph.
      // This rule runs after 'block' and before 'inline', so only update content
      // and leave children as an empty array for markdown-it's 'inline' pass.
      const rest = rawText.slice(match[0].length);
      if (!rest.trim()) {
        // Remove empty first paragraph (tokens i+1, i+2, i+3)
        tokens.splice(i + 1, 3);
      } else {
        firstInline.content = rest;
        firstInline.children = [];
      }
    }
  });
}

/** Optional safe CJK-Latin spacing applied strictly to text tokens outside code/math */
function applyCjkSpacing(text: string): string {
  return text
    .replace(/([\u4e00-\u9fff])([A-Za-z0-9])/g, '$1 $2')
    .replace(/([A-Za-z0-9])([\u4e00-\u9fff])/g, '$1 $2');
}

function cjkSpacingPlugin(md: MarkdownIt) {
  md.core.ruler.push('cjk_spacing', (state) => {
    if (!state.env?.cjkSpacing) return;
    for (const token of state.tokens) {
      if (token.type !== 'inline' || !token.children) continue;
      let skipDepth = 0;
      for (const child of token.children) {
        if (child.type === 'link_open') {
          skipDepth++;
          continue;
        }
        if (child.type === 'link_close') {
          skipDepth = Math.max(0, skipDepth - 1);
          continue;
        }
        if (skipDepth === 0 && child.type === 'text') {
          child.content = applyCjkSpacing(child.content);
        }
      }
    }
  });
}

/** Register :::container custom gadgets */
type MdToken = ReturnType<MarkdownIt['parse']>[number];

function registerContainers(md: MarkdownIt) {
  // Callout containers: :::tip Title ... :::
  for (const name of CALLOUT_TYPES) {
    md.use(container, name, {
      render(tokens: MdToken[], idx: number) {
        const info = tokens[idx].info.trim().slice(name.length).trim();
        if (tokens[idx].nesting === 1) {
          const type = normalizeCalloutType(name);
          const title = info || CALLOUT_LABELS[type] || name.toUpperCase();
          const iconSvg = CALLOUT_ICONS[type] || CALLOUT_ICONS.note;
          return `<div class="callout callout-${type}"><div class="callout-title"><span class="callout-icon">${iconSvg}</span><span>${escapeHtml(title)}</span></div><div class="callout-body">\n`;
        }
        return '</div></div>\n';
      },
    });
  }

  // :::card [Title] ... :::
  md.use(container, 'card', {
    render(tokens: MdToken[], idx: number) {
      const title = tokens[idx].info.trim().slice(4).trim();
      if (tokens[idx].nesting === 1) {
        return `<div class="gadget-card">${title ? `<div class="gadget-card-title">${escapeHtml(title)}</div>` : ''}\n`;
      }
      return '</div>\n';
    },
  });

  // :::timeline ... :::
  md.use(container, 'timeline', {
    render(tokens: MdToken[], idx: number) {
      return tokens[idx].nesting === 1 ? '<div class="gadget-timeline">\n' : '</div>\n';
    },
  });

  // :::kpi ... :::  (parses "value | label | sub" lines)
  md.use(container, 'kpi', {
    validate: (params: string) => params.trim().startsWith('kpi'),
    render(tokens: MdToken[], idx: number) {
      if (tokens[idx].nesting !== 1) return '';
      const rawLines: string[] = [];
      let j = idx + 1;
      while (j < tokens.length && tokens[j].type !== 'container_kpi_close') {
        if (tokens[j].type === 'inline') {
          rawLines.push(...tokens[j].content.split('\n'));
        }
        // Hide inner tokens from default rendering
        tokens[j].type = 'html_block';
        tokens[j].content = '';
        tokens[j].children = null;
        j++;
      }
      const cards = rawLines
        .map((l) => l.trim().replace(/^[-*]\s*/, ''))
        .filter(Boolean)
        .map((line) => {
          const [value = '', label = '', subText = ''] = line.split('|').map((s) => s.trim());
          return `<div class="kpi-card"><p class="kpi-value">${escapeHtml(value)}</p><p class="kpi-label">${escapeHtml(label)}</p>${subText ? `<p class="kpi-sub">${escapeHtml(subText)}</p>` : ''}</div>`;
        })
        .join('');
      return `<div class="kpi-grid">${cards}</div>\n`;
    },
  });

  // :::columns ... ||| ... :::
  md.use(container, 'columns', {
    validate: (params: string) => params.trim().startsWith('columns'),
    render(tokens: MdToken[], idx: number) {
      if (tokens[idx].nesting !== 1) return '';
      const innerStart = idx + 1;
      let innerEnd = innerStart;
      while (innerEnd < tokens.length && tokens[innerEnd].type !== 'container_columns_close') {
        innerEnd++;
      }

      // Split tokens on standalone "|||" paragraphs
      const groups: MdToken[][] = [[]];
      for (let k = innerStart; k < innerEnd; k++) {
        const t = tokens[k];
        if (
          t.type === 'paragraph_open' &&
          tokens[k + 1]?.type === 'inline' &&
          tokens[k + 1].content.trim() === '|||'
        ) {
          groups.push([]);
          k += 2; // skip inline + paragraph_close
          continue;
        }
        groups[groups.length - 1].push(t);
      }

      const validGroups = groups.filter((g) => g.length > 0);
      const colCount = Math.min(3, Math.max(1, validGroups.length));
      // Render each column group BEFORE silencing the original token objects
      const renderedCols = validGroups
        .map((group) => `<div class="gadget-col">${md.renderer.render(group, md.options, {})}</div>`)
        .join('');

      for (let k = innerStart; k < innerEnd; k++) {
        tokens[k].type = 'html_block';
        tokens[k].content = '';
        tokens[k].children = null;
      }

      return `<div class="gadget-columns" style="--cols:${colCount}">${renderedCols}</div>\n`;
    },
  });
}

function createMarkdownInstance(): MarkdownIt {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: false,
  });

  md.use(footnote);
  md.use(mark);
  md.use(sub);
  md.use(sup);
  md.use(deflist);
  md.use(taskLists, { enabled: false, label: true });
  md.use(katexPlugin);
  md.use(badgePlugin);
  registerContainers(md);
  md.use(calloutPlugin);
  md.use(cjkSpacingPlugin);

  // Wrap tables cleanly for responsive preview & print overflow safety
  const defaultTableOpen =
    md.renderer.rules.table_open || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  const defaultTableClose =
    md.renderer.rules.table_close || ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
    `<div class="table-wrap">${defaultTableOpen(tokens, idx, options, env, self)}`;
  md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
    `${defaultTableClose(tokens, idx, options, env, self)}</div>\n`;

  // Custom fenced code block renderer (Mermaid placeholder + highlight.js + lang badge)
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info.trim();
    const lang = info.split(/\s+/)[0].toLowerCase();
    const code = token.content;

    if (lang === 'mermaid') {
      const encoded = encodeURIComponent(code.trim());
      return `<div class="mermaid-block" data-mermaid="${encoded}"><div class="mermaid-loading">图表渲染中…</div></div>\n`;
    }

    const lineCount = code.split('\n').length;
    const isLong = lineCount > 24;
    let highlighted: string;
    if (lang && hljs.getLanguage(lang)) {
      try {
        highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      } catch {
        highlighted = escapeHtml(code);
      }
    } else {
      highlighted = escapeHtml(code);
    }

    const label = lang || 'text';
    return (
      `<div class="code-block-wrap${isLong ? ' is-long' : ''}">` +
      `<div class="code-block-header"><span>${escapeHtml(label)}</span><span>${lineCount} 行</span></div>` +
      `<pre class="code-block" data-lang="${escapeHtml(label)}"><code class="hljs language-${escapeHtml(label)}">${highlighted}</code></pre>` +
      `</div>\n`
    );
  };

  return md;
}

const mdInstance = createMarkdownInstance();

export interface RenderResult {
  html: string;
  detectedTitle: string;
}

export function renderMarkdownToHtml(
  source: string,
  options: { cjkSpacing?: boolean } = {},
): RenderResult {
  const preprocessed = preprocessMarkdown(source || '');
  const html = mdInstance.render(preprocessed, { cjkSpacing: Boolean(options.cjkSpacing) });

  // Extract first H1 text as default document title
  const h1Match = preprocessed.match(/^#\s+(.+)$/m);
  const detectedTitle = h1Match
    ? h1Match[1].replace(/[*_`~=#]/g, '').replace(/\[badge:[^\]]*\]/g, '').trim()
    : '';

  return { html, detectedTitle };
}
