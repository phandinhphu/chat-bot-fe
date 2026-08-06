import { AlertTriangle, File, FileText, FileType, Image, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatDate } from '../../utils/formatDate';
import { formatFileSize } from '../../utils/formatFileSize';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/tooltip';
import DeleteDocumentDialog from './DeleteDocumentDialog';
import DocumentSummaryDialog from './DocumentSummaryDialog';
import StatusBadge from './StatusBadge';

/**
 * Trả về icon phù hợp dựa trên MIME type hoặc tên file.
 */
function FileIcon({ fileName, mimeType }) {
  const name = (fileName || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  if (mime.includes('pdf') || name.endsWith('.pdf')) {
    return <FileText className="h-4 w-4 text-red-500 shrink-0" />;
  }
  if (mime.includes('wordprocessingml') || name.endsWith('.docx')) {
    return <FileType className="h-4 w-4 text-blue-500 shrink-0" />;
  }
  if (mime.startsWith('image/') || ['.png', '.jpg', '.jpeg'].some((ext) => name.endsWith(ext))) {
    return <Image className="h-4 w-4 text-purple-500 shrink-0" />;
  }
  return <File className="h-4 w-4 text-slate-500 shrink-0" />;
}

function getIsTakingTooLong(doc) {
  const isProcessing = doc.status === 'UPLOADED' || doc.status === 'PROCESSING';
  if (!isProcessing) return false;
  const timestamp = doc.uploadedAt || doc.createdAt;
  if (!timestamp) return false;
  const uploadTime = new Date(timestamp).getTime();
  return Date.now() - uploadTime > 120000;
}

/**
 * Hiển thị thông tin một tài liệu trong danh sách.
 *
 * @param {{ doc: object, deleteMutation: object, reindexMutation: object }} props
 */
export default function DocumentItem({ doc, deleteMutation, reindexMutation }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const isTakingTooLong = getIsTakingTooLong(doc);
  const isReady = doc.status === 'READY';
  const isFailed = doc.status === 'FAILED';
  const isReindexing = reindexMutation.isPending && reindexMutation.variables === doc.id;

  return (
    <>
      <div className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors">
        {/* File icon */}
        <FileIcon fileName={doc.fileName} mimeType={doc.mimeType} />

        {/* Info */}
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-sm font-medium text-foreground leading-snug"
            title={doc.fileName}
          >
            {doc.fileName}
          </p>
          <div className="mt-0.5 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-muted-foreground">
              {formatFileSize(doc.fileSize)}
            </span>
            <span className="text-[11px] text-muted-foreground">·</span>
            <span className="text-[11px] text-muted-foreground">
              {formatDate(doc.uploadedAt || doc.createdAt)}
            </span>
            <StatusBadge status={doc.status} />
            {isTakingTooLong && (
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="cursor-help text-amber-500 hover:text-amber-600 transition-colors">
                      <AlertTriangle className="h-3.5 w-3.5" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p className="text-xs font-normal">Xử lý đang mất nhiều thời gian hơn dự kiến</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex shrink-0 items-center gap-0.5">
          {/* Re-index button — chỉ hiện khi FAILED */}
          {isFailed && (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    id={`reindex-doc-${doc.id}`}
                    aria-label="Đánh mục lại tài liệu"
                    onClick={() => reindexMutation.mutate(doc.id)}
                    disabled={isReindexing}
                    className="shrink-0 rounded-md p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-primary/10 hover:text-primary transition-all focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
                  >
                    <RotateCcw
                      className={`h-3.5 w-3.5 ${isReindexing ? 'animate-spin' : ''}`}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Đánh mục lại tài liệu</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {/* Summary button — chỉ hiện khi READY */}
          {isReady && (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    id={`summary-doc-${doc.id}`}
                    aria-label="Xem tóm tắt tài liệu"
                    onClick={() => setSummaryDialogOpen(true)}
                    className="shrink-0 rounded-md p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-primary/10 hover:text-primary transition-all focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Xem tóm tắt AI</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {/* Delete button */}
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  id={`delete-doc-${doc.id}`}
                  aria-label="Xóa tài liệu"
                  onClick={() => setDeleteDialogOpen(true)}
                  disabled={deleteMutation.isPending}
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Xóa tài liệu</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <DeleteDocumentDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        documentName={doc.fileName}
        documentId={doc.id}
        deleteMutation={deleteMutation}
      />

      <DocumentSummaryDialog
        open={summaryDialogOpen}
        onOpenChange={setSummaryDialogOpen}
        document={doc}
      />
    </>
  );
}
