import React from 'react';
import { FilePlus2, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export interface SavedDoc {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

interface DocsSidebarProps {
  open: boolean;
  docs: SavedDoc[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onLoadSample: () => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return '刚刚';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function deriveTitle(doc: SavedDoc): string {
  if (doc.title.trim()) return doc.title.trim();
  const h1 = doc.content.match(/^#\s+(.+)$/m);
  if (h1) {
    return h1[1].replace(/[*_`~=#]/g, '').replace(/\[badge:[^\]]*\]/g, '').trim() || '未命名文稿';
  }
  const firstLine = doc.content.split('\n').find((l) => l.trim());
  return firstLine ? firstLine.trim().slice(0, 26) : '未命名文稿';
}

export const DocsSidebar: React.FC<DocsSidebarProps> = ({
  open,
  docs,
  activeId,
  onSelect,
  onCreate,
  onLoadSample,
  onDelete,
  onClose,
}) => {
  if (!open) return null;

  return (
    <aside className="docs-sidebar studio-sidebar-surface" aria-label="本地文稿">
      <div className="flex h-[38px] shrink-0 items-center justify-between px-3 pr-2">
        <span className="text-xs font-semibold text-foreground">文稿</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="rounded-full"
          onClick={onClose}
          aria-label="收起文稿栏"
        >
          <X />
        </Button>
      </div>

      <Separator />

      <div className="flex shrink-0 items-center gap-1.5 p-2.5">
        <Button
          type="button"
          size="sm"
          className="flex-1 rounded-full text-xs"
          onClick={onCreate}
        >
          <FilePlus2 data-icon="inline-start" />
          <span>新建</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-full px-2.5 text-xs"
          onClick={onLoadSample}
        >
          示例
        </Button>
      </div>

      <Separator />

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 p-2">
          {docs.map((doc) => {
            const isActive = doc.id === activeId;
            const displayTitle = deriveTitle(doc);
            const charCount = doc.content.replace(/\s+/g, '').length;
            return (
              <div
                key={doc.id}
                className={cn('doc-item', isActive && 'is-active')}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(doc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(doc.id);
                  }
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium text-foreground">
                    {displayTitle}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10.5px] text-muted-foreground">
                    <span>{formatRelativeTime(doc.updatedAt)}</span>
                    <span>{charCount} 字</span>
                  </div>
                </div>
                {docs.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="doc-delete-btn rounded-full text-muted-foreground hover:text-destructive"
                    aria-label="删除文稿"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(doc.id);
                    }}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
};
