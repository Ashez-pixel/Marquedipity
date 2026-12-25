import React from 'react';
import { FilePlus2, FileText, Trash2, X } from 'lucide-react';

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
    <aside className="docs-sidebar" aria-label="本地文稿">
      <div className="sidebar-header">
        <span className="sidebar-title">文稿</span>
        <button type="button" className="ui-btn ui-btn-ghost sidebar-icon-btn" onClick={onClose} aria-label="收起文稿栏">
          <X size={14} />
        </button>
      </div>

      <div className="sidebar-actions">
        <button type="button" className="ui-btn ui-btn-primary sidebar-act-btn" onClick={onCreate}>
          <FilePlus2 size={13} />
          <span>新建文稿</span>
        </button>
        <button type="button" className="ui-btn sidebar-act-btn" onClick={onLoadSample}>
          <FileText size={13} />
          <span>载入示例</span>
        </button>
      </div>

      <div className="docs-list">
        {docs.map((doc) => {
          const isActive = doc.id === activeId;
          const displayTitle = deriveTitle(doc);
          const charCount = doc.content.replace(/\s+/g, '').length;
          return (
            <div
              key={doc.id}
              className={`doc-item${isActive ? ' is-active' : ''}`}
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
              <div className="doc-item-main">
                <div className="doc-item-title">{displayTitle}</div>
                <div className="doc-item-meta">
                  <span>{formatRelativeTime(doc.updatedAt)}</span>
                  <span>{charCount} 字</span>
                </div>
              </div>
              {docs.length > 1 && (
                <button
                  type="button"
                  className="doc-delete-btn"
                  aria-label="删除文稿"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(doc.id);
                  }}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
