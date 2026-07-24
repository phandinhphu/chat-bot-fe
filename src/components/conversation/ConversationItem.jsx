import { useState, memo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Pencil, Trash2, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

/**
 * Item cuộc trò chuyện trong Sidebar
 * @param {{ id, title, createdAt }} conversation
 * @param {Function} onRename - Mở dialog đổi tên
 * @param {Function} onDelete - Mở dialog xóa
 */
const ConversationItem = memo(function ConversationItem({ conversation, onRename, onDelete }) {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const [isHovered, setIsHovered] = useState(false);

  const isActive = String(conversationId) === String(conversation.id);

  const handleClick = () => {
    navigate(`/chat/${conversation.id}`);
  };

  const handleRename = (e) => {
    e.stopPropagation();
    onRename(conversation);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete(conversation);
  };

  const formattedDate = conversation.createdAt
    ? dayjs(conversation.createdAt).format('DD/MM')
    : '';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        'group relative flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-all duration-150 select-none',
        'hover:bg-accent',
        isActive
          ? 'bg-accent font-medium text-accent-foreground'
          : 'text-foreground/80 hover:text-foreground'
      )}
    >
      {/* Icon */}
      <MessageSquare
        className={cn(
          'h-4 w-4 shrink-0 transition-colors',
          isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
        )}
      />

      {/* Title + Date */}
      <div className="min-w-0 flex-1">
        <p className="truncate leading-tight">{conversation.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{formattedDate}</p>
      </div>

      {/* Action buttons (hiện khi hover) */}
      {isHovered && (
        <div className="flex shrink-0 items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                onClick={handleRename}
                aria-label="Đổi tên cuộc trò chuyện"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Đổi tên</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                onClick={handleDelete}
                aria-label="Xóa cuộc trò chuyện"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Xóa</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Active indicator */}
      {isActive && (
        <div className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-primary" />
      )}
    </div>
  );
});

export { ConversationItem };
