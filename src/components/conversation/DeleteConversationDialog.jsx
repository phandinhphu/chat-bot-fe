import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Trash2, TriangleAlert } from 'lucide-react';

/**
 * Dialog xác nhận xóa conversation
 * @param {boolean} open
 * @param {Function} onOpenChange
 * @param {{ id: string|number, title: string } | null} conversation
 * @param {Function} onDelete - Callback khi xác nhận xóa (nhận conversationId)
 * @param {boolean} isLoading
 */
export function DeleteConversationDialog({
  open,
  onOpenChange,
  conversation,
  onDelete,
  isLoading,
}) {
  const handleDelete = () => {
    if (!conversation) return;
    onDelete(conversation.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <TriangleAlert className="h-5 w-5 text-destructive" />
            <DialogTitle>Xóa cuộc trò chuyện</DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            Xác nhận xóa cuộc trò chuyện
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-foreground">
            Bạn chắc chắn muốn xóa cuộc trò chuyện{' '}
            <span className="font-semibold">"{conversation?.title}"</span>?
          </p>
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            ⚠️ Thao tác này sẽ <strong>xóa vĩnh viễn</strong> toàn bộ tài liệu và lịch sử trò chuyện liên quan. Không thể hoàn tác.
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isLoading}
            className="gap-2"
          >
            <Trash2 className="h-4 w-4" />
            {isLoading ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
