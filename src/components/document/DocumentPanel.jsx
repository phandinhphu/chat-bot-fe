import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, FileStack, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/tooltip';
import { useDocuments } from '../../hooks/useDocuments';
import DocumentItem from './DocumentItem';
import DocumentUpload from './DocumentUpload';

// ─── Skeleton loader ─────────────────────────────────────────────────────────
function DocumentSkeleton() {
  return (
    <div className="px-3 py-1 space-y-1">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2.5 animate-pulse">
          <div className="h-4 w-4 rounded bg-muted-foreground/20 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-3/5 rounded bg-muted-foreground/20" />
            <div className="h-2.5 w-2/5 rounded bg-muted-foreground/15" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────
function EmptyDocuments() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-5 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
        <FileStack className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-medium text-foreground">Chưa có tài liệu</p>
        <p className="text-[11px] text-muted-foreground">
          Upload tài liệu để AI có thể trả lời dựa trên nội dung
        </p>
      </div>
    </div>
  );
}

/**
 * Panel quản lý tài liệu — hiển thị trong ChatPage khi đã chọn một conversation.
 *
 * @param {{ conversationId: string|number }} props
 */
export default function DocumentPanel({ conversationId }) {
  const [isOpen, setIsOpen] = useState(true);
  const {
    documents,
    isLoading,
    uploadMutation,
    batchUploadMutation,
    deleteMutation,
    reindexMutation,
    reindexAllMutation,
  } = useDocuments(conversationId);

  const count = documents?.data?.length;
  const hasFailedDocument = documents?.data?.some((d) => d.status === 'FAILED');

  return (
    <div className="border-b border-border bg-background/50 backdrop-blur-sm">
      {/* ─── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center">
        <button
          id="document-panel-toggle"
          aria-label={isOpen ? 'Thu gọn panel tài liệu' : 'Mở panel tài liệu'}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((v) => !v)}
          className="flex flex-1 items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-muted/40 transition-colors"
        >
          <div className="flex items-center gap-2">
            <FileStack className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-sm font-medium text-foreground">
              Tài liệu
            </span>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              {count}/10
            </span>
          </div>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {/* Re-index all button — chỉ hiện khi có document FAILED */}
        {hasFailedDocument && (
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  id="reindex-all-documents"
                  aria-label="Đánh mục lại tất cả tài liệu"
                  onClick={() => reindexAllMutation.mutate()}
                  disabled={reindexAllMutation.isPending}
                  className="shrink-0 rounded-md p-2 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors disabled:pointer-events-none disabled:opacity-40"
                >
                  <RotateCcw
                    className={`h-4 w-4 ${reindexAllMutation.isPending ? 'animate-spin' : ''}`}
                  />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="text-xs font-normal">Đánh mục lại tất cả tài liệu thất bại</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      {/* ─── Collapsible body ──────────────────────────────────────────────── */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="document-panel-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            {/* Upload zone */}
            <DocumentUpload
              uploadMutation={uploadMutation}
              batchUploadMutation={batchUploadMutation}
              documentCount={count}
            />

            {/* Document list */}
            {isLoading ? (
              <DocumentSkeleton />
            ) : count === 0 ? (
              <EmptyDocuments />
            ) : (
              <div className="pb-1">
                <AnimatePresence>
                  {documents?.data?.map((doc) => (
                    <motion.div
                      key={doc.id}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.15 }}
                    >
                      <DocumentItem
                        doc={doc}
                        deleteMutation={deleteMutation}
                        reindexMutation={reindexMutation}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
