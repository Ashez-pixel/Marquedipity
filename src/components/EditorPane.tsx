import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ClipboardPaste,
  Columns2,
  Eye,
  PenLine,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { resolveSmartPaste } from '../engine/smartPaste';
import type { WorkspaceView } from './PreviewPane';

interface GadgetSnippet {
  label: string;
  tag: string;
  snippet: string;
}

const GADGET_SNIPPETS: GadgetSnippet[] = [
  {
    label: '提示框（Note）',
    tag: 'Callout',
    snippet: '\n> [!NOTE] 说明标题\n> 在这里写补充说明。\n',
  },
  {
    label: '提醒框（Tip / Warning）',
    tag: 'Callout',
    snippet: '\n> [!TIP] 实用建议\n> 写下关键操作建议。\n\n> [!WARNING] 注意事项\n> 标出容易遗漏的限制。\n',
  },
  {
    label: '定理与证明',
    tag: 'LaTeX',
    snippet: '\n> [!THEOREM] 定理标题\n> 陈述核心结论与条件。\n\n> [!PROOF]\n> 写出关键推导过程。\n',
  },
  {
    label: 'KPI 指标卡片',
    tag: 'Grid',
    snippet: '\n:::kpi\n98.6% | 核心指标 | 较上月 +3.2%\n120 ms | 响应耗时 | P95 稳定区间\n24 h | 持续可用 | 全天候运行\n:::\n',
  },
  {
    label: '并排分栏',
    tag: 'Columns',
    snippet: '\n:::columns\n**左栏标题**\n\n- 要点一\n- 要点二\n\n|||\n\n**右栏标题**\n\n- 对比项一\n- 对比项二\n:::\n',
  },
  {
    label: '时间线',
    tag: 'Timeline',
    snippet: '\n:::timeline\n- **阶段一**：明确核心目标与边界。\n- **阶段二**：搭建原型并验证关键路径。\n- **阶段三**：完成最终排版与导出。\n:::\n',
  },
  {
    label: 'Mermaid 流程图',
    tag: 'SVG',
    snippet: '\n```mermaid\nflowchart LR\n    A[输入] --> B[处理]\n    B --> C{判断}\n    C -->|通过| D[导出 PDF]\n    C -->|调整| A\n```\n',
  },
  {
    label: '数学公式与化学式',
    tag: 'KaTeX',
    snippet: '\n$$\nE = mc^2, \\qquad \\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}\n$$\n\n化学式：$\\ce{CO2 + H2O <=> H2CO3}$\n',
  },
  {
    label: '表格',
    tag: 'GFM',
    snippet: '\n| 维度 | 方案 A | 方案 B |\n| :--- | :--- | :--- |\n| 成本 | 低 | 中 |\n| 质量 | 稳健 | 极高 |\n',
  },
  {
    label: '折叠块',
    tag: 'Details',
    snippet: '\n<details>\n<summary>展开补充细节</summary>\n导出 PDF 时会自动展开全部内容。\n</details>\n',
  },
  {
    label: '手动分页符',
    tag: 'Break',
    snippet: '\n---pagebreak---\n',
  },
];

interface EditorPaneProps {
  value: string;
  onChange: (next: string) => void;
  smartPaste: boolean;
  onToggleSmartPaste: (enabled: boolean) => void;
  syncScroll: boolean;
  onToggleSyncScroll: (enabled: boolean) => void;
  onEditorScrollRatio?: (ratio: number) => void;
  viewMode: WorkspaceView;
  onViewModeChange: (mode: WorkspaceView) => void;
  hidden: boolean;
  fullWidth: boolean;
  widthPercent: number;
  onNotify: (msg: string, actionLabel?: string, onAction?: () => void) => void;
}

export const EditorPane: React.FC<EditorPaneProps> = ({
  value,
  onChange,
  smartPaste,
  onToggleSmartPaste,
  syncScroll,
  onToggleSyncScroll,
  onEditorScrollRatio,
  viewMode,
  onViewModeChange,
  hidden,
  fullWidth,
  widthPercent,
  onNotify,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const insertTextAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = `${value.slice(0, start)}${snippet}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  const replaceSelectionWith = (snippet: string, start: number, end: number) => {
    const next = `${value.slice(0, start)}${snippet}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const plain = e.clipboardData.getData('text/plain');
    const html = e.clipboardData.getData('text/html');
    const result = resolveSmartPaste(plain, html, smartPaste);
    if (!result.converted) return;

    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const prevValue = value;
    replaceSelectionWith(result.text, start, end);

    onNotify('已转换富文本为 Markdown', '改用纯文本', () => {
      const reverted = `${prevValue.slice(0, start)}${result.plainFallback}${prevValue.slice(end)}`;
      onChange(reverted);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertTextAtCursor('  ');
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (!syncScroll || !onEditorScrollRatio) return;
    const el = e.currentTarget;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) return;
    onEditorScrollRatio(el.scrollTop / maxScroll);
  };

  const handlePasteButton = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) insertTextAtCursor(text);
    } catch {
      onNotify('请直接按 Ctrl + V 粘贴');
    }
  };

  const importFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      onChange(String(reader.result || ''));
      onNotify(`已导入 ${file.name}`);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) importFile(file);
  };

  const charCount = value.replace(/\s+/g, '').length;
  const readingMinutes = Math.max(1, Math.round(charCount / 420));

  return (
    <section
      className={`editor-pane${hidden ? ' is-hidden' : ''}${fullWidth ? ' is-full' : ''}${dragging ? ' is-dragging' : ''}`}
      style={!hidden && !fullWidth ? { width: `${widthPercent}%` } : undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      aria-label="Markdown 编辑器"
    >
      <div className="pane-toolbar">
        <div className="toolbar-group">
          <div className="popover-anchor" ref={menuRef}>
            <button type="button" className="ui-btn" onClick={() => setMenuOpen((v) => !v)}>
              <Plus size={13} />
              <span>插入组件</span>
              <ChevronDown size={12} />
            </button>
            {menuOpen && (
              <div className="dropdown-menu align-left" style={{ minWidth: 220, maxHeight: 380, overflowY: 'auto' }}>
                {GADGET_SNIPPETS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      insertTextAtCursor(item.snippet);
                    }}
                  >
                    <span>{item.label}</span>
                    <span className="menu-tag">{item.tag}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={handlePasteButton}>
            <ClipboardPaste size={13} />
            <span>粘贴</span>
          </button>
        </div>

        <div className="toolbar-group">
          {viewMode === 'editor' && (
            <div className="segmented" role="group" aria-label="视图模式">
              <button
                type="button"
                className="seg-btn"
                onClick={() => onViewModeChange('split')}
              >
                <Columns2 size={12} />
                <span>分屏</span>
              </button>
              <button
                type="button"
                className="seg-btn is-active"
                onClick={() => onViewModeChange('editor')}
              >
                <PenLine size={12} />
                <span>仅编辑</span>
              </button>
              <button
                type="button"
                className="seg-btn"
                onClick={() => onViewModeChange('preview')}
              >
                <Eye size={12} />
                <span>仅预览</span>
              </button>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".md,.markdown,.txt"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importFile(f);
              e.target.value = '';
            }}
          />
          <button type="button" className="ui-btn ui-btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={13} />
            <span>导入文件</span>
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-ghost"
            disabled={!value}
            onClick={() => onChange('')}
          >
            <Trash2 size={13} />
            <span>清空</span>
          </button>
        </div>
      </div>

      <textarea
        ref={textareaRef}
        className="editor-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        onScroll={handleScroll}
        placeholder="粘贴 Markdown 或拖入 .md 文件"
        spellCheck={false}
      />

      <div className="editor-footer">
        <div className="footer-stats">
          <span>{charCount} 字</span>
          <span>约 {readingMinutes} 分钟</span>
        </div>
        <div className="footer-stats">
          {viewMode === 'split' && (
            <label className="inline-toggle">
              <input
                type="checkbox"
                checked={syncScroll}
                onChange={(e) => onToggleSyncScroll(e.target.checked)}
              />
              <span>同步滚动</span>
            </label>
          )}
          <label className="inline-toggle">
            <input
              type="checkbox"
              checked={smartPaste}
              onChange={(e) => onToggleSmartPaste(e.target.checked)}
            />
            <span>智能还原粘贴</span>
          </label>
        </div>
      </div>
    </section>
  );
};
