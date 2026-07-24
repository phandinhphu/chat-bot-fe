import { useRef, useState, useEffect, useCallback } from 'react';
import { Send, Loader2, Filter, X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const MAX_ROWS = 4;
const LINE_HEIGHT_PX = 24; // approx 1.5rem

/**
 * Auto-resizing chat input with document filter dropdown and suggested questions.
 *
 * @param {{
 *   onSend: (question: string, documentIds: number[]) => void,
 *   isSending: boolean,
 *   readyDocuments: Array<{ id: number, fileName: string }>,
 *   suggestedQuestions: string[],
 * }} props
 */
export default function ChatInput({ onSend, isSending, readyDocuments = [], suggestedQuestions = [] }) {
  const [value, setValue] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [useStream, setUseStream] = useState(true);
  const textareaRef = useRef(null);
  const filterRef = useRef(null);

  const hasReadyDocs = readyDocuments.length > 0;
  const isEmpty = value.trim() === '';
  const isDisabled = isEmpty || isSending || !hasReadyDocs;

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxH = LINE_HEIGHT_PX * MAX_ROWS + 24; // padding
    el.style.height = Math.min(el.scrollHeight, maxH) + 'px';
    el.style.overflowY = el.scrollHeight > maxH ? 'auto' : 'hidden';
  }, [value]);

  // Close filter dropdown when clicking outside
  useEffect(() => {
    function handleOutside(e) {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowFilter(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isSending || !hasReadyDocs) return;
    onSend(trimmed, selectedDocIds, useStream);
    setValue('');
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [value, isSending, hasReadyDocs, onSend, selectedDocIds, useStream]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleDocFilter = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const clearFilters = () => setSelectedDocIds([]);

  const selectedDocs = readyDocuments.filter((d) => selectedDocIds.includes(d.id));

  return (
    <div className="border-t border-border bg-background/80 backdrop-blur-sm px-4 pt-3 pb-4 space-y-2">
      {/* Suggested Questions chips */}
      {suggestedQuestions.length > 0 && !isSending && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground shrink-0">
            <Sparkles className="h-3 w-3" />
            Gợi ý:
          </span>
          {suggestedQuestions.map((q, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (!isSending && hasReadyDocs) onSend(q, selectedDocIds, useStream);
              }}
              disabled={isSending || !hasReadyDocs}
              className="inline-flex items-center rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] text-foreground/80 transition-all hover:border-primary/50 hover:bg-primary/8 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed max-w-[260px] truncate"
              title={q}
            >
              {q.length > 55 ? q.slice(0, 55) + '…' : q}
            </button>
          ))}
        </div>
      )}

      {/* Filter chips */}
      {selectedDocs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">Tìm trong:</span>
          {selectedDocs.map((doc) => (
            <span
              key={doc.id}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary"
            >
              {doc.fileName.length > 20 ? doc.fileName.slice(0, 20) + '…' : doc.fileName}
              <button
                onClick={() => toggleDocFilter(doc.id)}
                className="ml-0.5 rounded-full hover:text-destructive transition-colors"
                aria-label={`Bỏ chọn ${doc.fileName}`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
          <button
            onClick={clearFilters}
            className="text-[11px] text-muted-foreground hover:text-destructive transition-colors underline underline-offset-2"
          >
            Xóa lọc
          </button>
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2">
        {/* Document filter button */}
        {readyDocuments.length > 1 && (
          <div className="relative" ref={filterRef}>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                'h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground',
                selectedDocIds.length > 0 && 'text-primary hover:text-primary'
              )}
              onClick={() => setShowFilter((v) => !v)}
              aria-label="Lọc theo tài liệu"
              type="button"
            >
              <Filter className="h-4 w-4" />
              {selectedDocIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground">
                  {selectedDocIds.length}
                </span>
              )}
            </Button>

            {/* Dropdown */}
            {showFilter && (
              <div className="absolute bottom-full left-0 mb-2 w-64 rounded-xl border border-border bg-popover shadow-xl z-50 overflow-hidden">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-xs font-semibold text-foreground">Lọc theo tài liệu</p>
                  <p className="text-[11px] text-muted-foreground">Không chọn = tìm tất cả</p>
                </div>
                <div className="max-h-48 overflow-y-auto py-1">
                  {readyDocuments.map((doc) => {
                    const isChecked = selectedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        onClick={() => toggleDocFilter(doc.id)}
                        className={cn(
                          'flex w-full items-center gap-2.5 px-3 py-2 text-xs text-left transition-colors hover:bg-muted/50',
                          isChecked && 'bg-primary/5 text-primary'
                        )}
                      >
                        {/* Checkbox visual */}
                        <span
                          className={cn(
                            'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border',
                            isChecked
                              ? 'bg-primary border-primary'
                              : 'border-muted-foreground/40'
                          )}
                        >
                          {isChecked && (
                            <svg className="h-2 w-2 fill-primary-foreground" viewBox="0 0 8 8">
                              <path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                        <span className="truncate">{doc.fileName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Textarea */}
        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            id="chat-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              !hasReadyDocs
                ? 'Upload tài liệu để bắt đầu trò chuyện…'
                : 'Đặt câu hỏi… (Enter để gửi, Shift+Enter để xuống dòng)'
            }
            disabled={isSending || !hasReadyDocs}
            rows={1}
            className={cn(
              'w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-6',
              'placeholder:text-muted-foreground/60 transition-colors outline-none',
              'focus:border-ring focus:ring-2 focus:ring-ring/20',
              'disabled:cursor-not-allowed disabled:opacity-50',
              'max-h-[calc(6lh+1.25rem)] overflow-hidden'
            )}
          />
        </div>

        {/* Send button */}
        <Button
          id="chat-send-btn"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-xl"
          onClick={handleSubmit}
          disabled={isDisabled}
          aria-label="Gửi tin nhắn"
          type="button"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Hint text + Stream toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-muted-foreground/50 px-1 select-none">
        <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-muted-foreground/60 hover:text-foreground/80 transition-colors">
          <input
            type="checkbox"
            checked={useStream}
            onChange={(e) => setUseStream(e.target.checked)}
            className="rounded border-input text-primary bg-background focus:ring-ring focus:ring-1 cursor-pointer"
          />
          Hiển thị dạng gõ chữ (Streaming)
        </label>
        <span className="text-center sm:text-right">
          AI trả lời dựa trên tài liệu đã upload · Nội dung có thể không chính xác 100%
        </span>
      </div>
    </div>
  );
}
