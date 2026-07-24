import { useQuery } from '@tanstack/react-query';
import { FileText, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { getDocumentSummary } from '../../api/documentApi';

/**
 * Dialog hiển thị tóm tắt AI của một tài liệu.
 *
 * @param {{ open: boolean, onOpenChange: Function, document: object|null }} props
 */
export default function DocumentSummaryDialog({ open, onOpenChange, document }) {
  const {
    data: summaryData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['document-summary', document?.id],
    queryFn: () => getDocumentSummary(document.id),
    enabled: open && !!document?.id,
    staleTime: 5 * 60_000, // cache 5 phút
    select: (res) => res?.data ?? res,
  });

  const summary = summaryData?.summary;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base">Tóm tắt tài liệu</DialogTitle>
              {document?.fileName && (
                <DialogDescription className="truncate text-xs mt-0.5">
                  {document.fileName}
                </DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="mt-2">
          {isLoading ? (
            /* Loading state */
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-sm">Đang tải tóm tắt...</p>
            </div>
          ) : isError ? (
            /* Error state */
            <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
              <AlertCircle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
              <p className="text-sm text-destructive">
                Không thể tải tóm tắt tài liệu. Vui lòng thử lại sau.
              </p>
            </div>
          ) : summary ? (
            /* Summary content */
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <FileText className="h-3.5 w-3.5" />
                <span>Tóm tắt AI</span>
              </div>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {summary}
              </p>
            </div>
          ) : (
            /* Empty state */
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <Sparkles className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Tóm tắt chưa được tạo cho tài liệu này.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
