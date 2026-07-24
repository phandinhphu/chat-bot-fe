import { useState } from 'react';
import { SquarePen, MessageSquareDashed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ConversationItem } from '../conversation/ConversationItem';
import { CreateConversationDialog } from '../conversation/CreateConversationDialog';
import { RenameConversationDialog } from '../conversation/RenameConversationDialog';
import { DeleteConversationDialog } from '../conversation/DeleteConversationDialog';
import { useConversations } from '../../hooks/useConversations';
import { MAX_CONVERSATIONS } from '../../utils/constants';
import { cn } from '@/lib/utils';

/**
 * Sidebar hiển thị danh sách conversations và nút tạo mới
 * @param {Function} onClose - Dùng trên mobile để đóng sidebar sau khi điều hướng
 */
export function Sidebar({ onClose }) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    conversations,
    isLoading,
    createConversation,
    isCreating,
    updateConversation,
    isUpdating,
    deleteConversation,
    isDeleting,
  } = useConversations();

  const isAtLimit = conversations.length >= MAX_CONVERSATIONS;

  const handleNavigate = () => {
    onClose?.();
  };

  const handleCreate = (data) => {
    createConversation(data);
    handleNavigate();
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
            AI
          </div>
          <span className="text-sm font-semibold tracking-tight">RAG Chatbot</span>
        </div>

        {/* New Chat button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                'h-8 w-8 shrink-0 text-sidebar-foreground/70 hover:text-sidebar-foreground',
                isAtLimit && 'cursor-not-allowed opacity-50'
              )}
              onClick={() => !isAtLimit && setIsCreateOpen(true)}
              aria-label="Tạo cuộc trò chuyện mới"
              disabled={isAtLimit}
            >
              <SquarePen className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {isAtLimit
              ? `Đã đạt giới hạn ${MAX_CONVERSATIONS} cuộc trò chuyện`
              : 'Cuộc trò chuyện mới'}
          </TooltipContent>
        </Tooltip>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* Conversation List */}
      <ScrollArea className="flex-1">
        <div className="space-y-0.5 p-2">
          {isLoading ? (
            // Loading skeleton
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg px-3 py-2.5">
                <Skeleton className="h-4 w-4 shrink-0 rounded" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-3/4 rounded" />
                  <Skeleton className="h-2.5 w-1/4 rounded" />
                </div>
              </div>
            ))
          ) : conversations.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <MessageSquareDashed className="h-8 w-8 text-sidebar-foreground/30" />
              <p className="text-xs text-sidebar-foreground/50">
                Chưa có cuộc trò chuyện nào.
                <br />
                Tạo mới để bắt đầu!
              </p>
            </div>
          ) : (
            // Conversation list (mới nhất trên cùng)
            conversations
              .slice()
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  onRename={setRenameTarget}
                  onDelete={setDeleteTarget}
                />
              ))
          )}
        </div>
      </ScrollArea>

      {/* Footer: conversation count indicator */}
      <Separator className="bg-sidebar-border" />
      <div className="px-4 py-3">
        <p className="text-xs text-sidebar-foreground/40">
          {conversations.length}/{MAX_CONVERSATIONS} cuộc trò chuyện
        </p>
      </div>

      {/* Dialogs */}
      <CreateConversationDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCreate={handleCreate}
        isLoading={isCreating}
        currentCount={conversations.length}
      />

      <RenameConversationDialog
        open={!!renameTarget}
        onOpenChange={(open) => !open && setRenameTarget(null)}
        conversation={renameTarget}
        onRename={updateConversation}
        isLoading={isUpdating}
      />

      <DeleteConversationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        conversation={deleteTarget}
        onDelete={deleteConversation}
        isLoading={isDeleting}
      />
    </div>
  );
}
