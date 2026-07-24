import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';

const PREVIEW_MAX_LENGTH = 150;

function CitationItem({ citation }) {
  const preview =
    citation.content?.length > PREVIEW_MAX_LENGTH
      ? citation.content.slice(0, PREVIEW_MAX_LENGTH) + '…'
      : citation.content;

  return (
    <div className="rounded-lg border border-border bg-background/60 p-3 text-xs space-y-1">
      {/* Title row */}
      <div className="flex items-center gap-1.5 font-medium text-foreground">
        <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate">{citation.documentTitle}</span>
        {citation.pageNumber != null && (
          <span className="ml-auto shrink-0 text-muted-foreground font-normal">
            Trang {citation.pageNumber}
          </span>
        )}
      </div>

      {/* Preview */}
      {preview && (
        <p className="text-muted-foreground leading-relaxed line-clamp-3">{preview}</p>
      )}
    </div>
  );
}

/**
 * Collapsible citations list — hiển thị bên dưới ASSISTANT bubble.
 *
 * @param {{ citations: CitationResponse[] }} props
 */
export default function Citations({ citations }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-2">
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
      >
        <span className="text-base leading-none">📎</span>
        {isOpen ? (
          <>
            <span>Ẩn nguồn</span>
            <ChevronUp className="h-3 w-3" />
          </>
        ) : (
          <>
            <span>{citations.length} nguồn tham khảo</span>
            <ChevronDown className="h-3 w-3" />
          </>
        )}
      </button>

      {/* Collapsible content */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="citations-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="mt-2 space-y-2">
              {citations.map((citation, i) => (
                <CitationItem key={`${citation.documentId}-${citation.chunkIndex}`} citation={citation} index={i} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
