import React, { useRef, useState } from 'react';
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
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { resolveSmartPaste } from '../engine/smartPaste';
import type { WorkspaceView } from './PreviewPane';

interface GadgetSnippet {
  label: string;
  snippet: string;
}

const GADGET_SNIPPETS: GadgetSnippet[] = [
  {
    label: '说明框',
    snippet: '\n> [!NOTE] 说明\n> 补充背景或前提条件。\n',
  },
  {
    label: '提示框',
    snippet: '\n> [!TIP] 建议\n> 写下关键操作建议。\n',
  },
  {
    label: '警告框',
    snippet: '\n> [!WARNING] 注意\n> 标出容易遗漏的限制。\n',
  },
  {
    label: '定理与证明',
    snippet: '\n> [!THEOREM] 定理\n> 陈述核心结论与条件。\n\n> [!PROOF]\n> 写出关键推导过程。\n',
  },
  {
    label: '指标卡',
    snippet: '\n:::kpi\n60–72 字 | 理想行长 | 西文舒适区\n1.65× | 基准行高 | 降低回视疲劳\n3:1 | 留白比例 | 页边与栏距\n:::\n',
  },
  {
    label: '分栏',
    snippet: '\n:::columns\n**左栏**\n\n- 要点一\n- 要点二\n\n|||\n\n**右栏**\n\n- 对比项一\n- 对比项二\n:::\n',
  },
  {
    label: '时间线',
    snippet: '\n:::timeline\n- **第一阶段**：明确目标与边界。\n- **第二阶段**：完成主体结构与验证。\n- **第三阶段**：校对并导出成稿。\n:::\n',
  },
  {
    label: '流程图',
    snippet: '\n```mermaid\nflowchart LR\n    A[输入] --> B[整理]\n    B --> C{校对}\n    C -->|定稿| D[导出 PDF]\n    C -->|修改| A\n```\n',
  },
  {
    label: '数学公式',
    snippet: '\n$$\nE = mc^2, \\qquad \\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}\n$$\n',
  },
  {
    label: '表格',
    snippet: '\n| 维度 | 方案 A | 方案 B |\n| :--- | :--- | :--- |\n| 密度 | 紧凑 | 舒展 |\n| 用途 | 报告 | 长文 |\n',
  },
  {
    label: '折叠块',
    snippet: '\n<details>\n<summary>补充说明</summary>\n导出 PDF 时会自动展开。\n</details>\n',
  },
  {
    label: '分页符',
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
  const [dragging, setDragging] = useState(false);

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

    onNotify('已转为 Markdown', '改用纯文本', () => {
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
      onNotify('请按 Ctrl + V 粘贴');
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

  return (
    <section
      className={cn(
        'editor-pane',
        hidden && 'is-hidden',
        fullWidth && 'is-full',
        dragging && 'is-dragging',
      )}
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
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-2.5 text-xs"
                />
              }
            >
              <Plus data-icon="inline-start" />
              <span>插入</span>
              <ChevronDown data-icon="inline-end" className="text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={6} className="studio-floating w-40">
              <DropdownMenuGroup>
                {GADGET_SNIPPETS.map((item) => (
                  <DropdownMenuItem
                    key={item.label}
                    onClick={() => insertTextAtCursor(item.snippet)}
                  >
                    <span>{item.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full px-2.5 text-xs"
            onClick={handlePasteButton}
          >
            <ClipboardPaste data-icon="inline-start" />
            <span>粘贴</span>
          </Button>
        </div>

        <div className="toolbar-group">
          {viewMode === 'editor' && (
            <ToggleGroup
              className="capsule-group studio-glass-pill mr-1"
              spacing={0}
              aria-label="视图模式"
              value={[viewMode]}
              onValueChange={(next) => {
                const val = next[0] as WorkspaceView | undefined;
                if (val) onViewModeChange(val);
              }}
            >
              <ToggleGroupItem value="split">
                <Columns2 data-icon="inline-start" />
                <span>分屏</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="editor">
                <PenLine data-icon="inline-start" />
                <span>仅编辑</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="preview">
                <Eye data-icon="inline-start" />
                <span>仅预览</span>
              </ToggleGroupItem>
            </ToggleGroup>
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
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full px-2.5 text-xs"
            onClick={() => fileRef.current?.click()}
          >
            <Upload data-icon="inline-start" />
            <span>导入</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full px-2.5 text-xs"
            disabled={!value}
            onClick={() => onChange('')}
          >
            <Trash2 data-icon="inline-start" />
            <span>清空</span>
          </Button>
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
        placeholder="粘贴 Markdown，或拖入 .md 文件"
        spellCheck={false}
      />

      <div className="editor-footer">
        <span className="tabular-nums">{charCount} 字</span>
        <div className="flex items-center gap-3.5">
          {viewMode === 'split' && (
            <label className="flex cursor-pointer items-center gap-1.5 select-none hover:text-foreground">
              <Switch
                size="sm"
                checked={syncScroll}
                onCheckedChange={onToggleSyncScroll}
              />
              <span>同步滚动</span>
            </label>
          )}
          <label className="flex cursor-pointer items-center gap-1.5 select-none hover:text-foreground">
            <Switch
              size="sm"
              checked={smartPaste}
              onCheckedChange={onToggleSmartPaste}
            />
            <span>粘贴转 Markdown</span>
          </label>
        </div>
      </div>
    </section>
  );
};
