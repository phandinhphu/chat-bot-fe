import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

/**
 * Confirmation dialog trước khi xóa tài liệu.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   documentName: string,
 *   documentId: string|number,
 *   deleteMutation: object,
 * }} props
 */
export default function DeleteDocumentDialog({
  open,
  onOpenChange,
  documentName,
  documentId,
  deleteMutation,
}) {
  const handleConfirm = async () => {
    await deleteMutation.mutateAsync(documentId);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <DialogTitle>Xóa tài liệu?</DialogTitle>
          </div>
          <DialogDescription className="leading-relaxed pl-[52px] -mt-1">
            Bạn đang xóa{' '}
            <span className="font-medium text-foreground">"{documentName}"</span>.
            <br />
            Thao tác này sẽ xóa toàn bộ dữ liệu đã trích xuất. AI sẽ không còn
            truy cập được nội dung này.
            <br />
            <span className="text-destructive font-medium">Không thể hoàn tác.</span>
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            id="cancel-delete-document"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleteMutation.isPending}
          >
            Hủy
          </Button>
          <Button
            id="confirm-delete-document"
            variant="destructive"
            onClick={handleConfirm}
            disabled={deleteMutation.isPending}
            className="gap-2"
          >
            {deleteMutation.isPending ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Đang xóa...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Xóa vĩnh viễn
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
