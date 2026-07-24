import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import ChatMessage from './ChatMessage';
import TypingIndicator from './TypingIndicator';

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function MessageSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      {/* AI message skeleton */}
      <div className="flex items-start gap-2">
        <Skeleton className="h-7 w-7 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-64 rounded-xl" />
          <Skeleton className="h-4 w-48 rounded-xl" />
          <Skeleton className="h-4 w-56 rounded-xl" />
        </div>
      </div>
      {/* User message skeleton */}
      <div className="flex justify-end">
        <div className="space-y-2">
          <Skeleton className="h-4 w-48 rounded-xl ml-auto" />
          <Skeleton className="h-4 w-40 rounded-xl ml-auto" />
        </div>
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyMessages() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-center px-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <MessageSquare className="h-6 w-6 text-muted-foreground/50" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">Chưa có tin nhắn</p>
        <p className="text-xs text-muted-foreground">
          Hãy đặt câu hỏi đầu tiên!
        </p>
      </div>
    </div>
  );
}

/**
 * Renders the message history list.
 *
 * @param {{
 *   messages: MessageResponse[],
 *   isLoadingHistory: boolean,
 *   isSending: boolean,
 * }} props
 */
export default function MessageList({ messages, isLoadingHistory, isSending }) {
  const bottomRef = useRef(null);

  // Auto-scroll to bottom whenever messages change or AI starts/stops typing
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  return (
    <div className="flex-1 overflow-y-auto py-2 scroll-smooth">
      {isLoadingHistory ? (
        <MessageSkeleton />
      ) : messages.length === 0 ? (
        <EmptyMessages />
      ) : (
        <div className="flex flex-col gap-0.5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChatMessage message={msg} />
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          <AnimatePresence>
            {isSending && (
              <motion.div
                key="typing"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.2 }}
              >
                <TypingIndicator />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Invisible anchor for auto-scroll */}
      <div ref={bottomRef} />
    </div>
  );
}
