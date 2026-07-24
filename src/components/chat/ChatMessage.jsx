import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { AlertTriangle } from 'lucide-react';
import Citations from './Citations';

dayjs.locale('vi');

// ─── Detect special AI response messages ──────────────────────────────────────
const NO_DOCUMENT_MSG = 'Conversation này chưa có tài liệu.';
const NO_RESULT_MSG = 'Tôi không tìm thấy thông tin liên quan';

function isNoDocumentResponse(content) {
  return content?.trim() === NO_DOCUMENT_MSG;
}

function isNoResultResponse(content) {
  return content?.trim().startsWith(NO_RESULT_MSG);
}

// ─── Timestamp ────────────────────────────────────────────────────────────────
function Timestamp({ createdAt }) {
  if (!createdAt) return null;
  return (
    <span className="mt-1 block text-[10px] text-muted-foreground/60 select-none">
      {dayjs(createdAt).format('HH:mm')}
    </span>
  );
}

// ─── USER bubble ──────────────────────────────────────────────────────────────
function UserMessage({ message }) {
  return (
    <div className="flex justify-end px-4 py-1">
      <div className="max-w-[75%]">
        <div className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-primary-foreground shadow-sm">
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
        </div>
        <Timestamp createdAt={message.createdAt} />
      </div>
    </div>
  );
}

// ─── ASSISTANT bubble ─────────────────────────────────────────────────────────
function AssistantMessage({ message }) {
  const isNoDoc = isNoDocumentResponse(message.content);
  const isNoResult = isNoResultResponse(message.content);

  return (
    <div className="flex items-start gap-2 px-4 py-1">
      {/* Avatar */}
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold select-none">
        AI
      </div>

      <div className="max-w-[80%]">
        {/* Bubble */}
        <div
          className={`rounded-2xl rounded-tl-sm px-4 py-2.5 shadow-sm ${
            isNoDoc
              ? 'bg-amber-500/10 border border-amber-500/30'
              : 'bg-muted'
          }`}
        >
          {/* No-document special case */}
          {isNoDoc ? (
            <div className="flex items-start gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-sm font-medium">Conversation chưa có tài liệu</p>
                <p className="mt-0.5 text-xs text-amber-600/80 dark:text-amber-400/80">
                  Hãy upload ít nhất một tài liệu để AI có thể trả lời.
                </p>
              </div>
            </div>
          ) : isNoResult ? (
            /* No-result special case */
            <p className="text-sm italic text-muted-foreground leading-relaxed">
              {message.content}
            </p>
          ) : (
            /* Normal Markdown response */
            <div className="prose prose-sm dark:prose-invert max-w-none chat-markdown">
              <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Citations */}
        {message.citations && message.citations.length > 0 && (
          <Citations citations={message.citations} />
        )}

        <Timestamp createdAt={message.createdAt} />
      </div>
    </div>
  );
}

// ─── Main ChatMessage component ───────────────────────────────────────────────
/**
 * Renders a single chat message bubble — USER (right) or ASSISTANT (left).
 *
 * @param {{ message: MessageResponse }} props
 */
export default function ChatMessage({ message }) {
  if (message.role === 'USER') {
    return <UserMessage message={message} />;
  }
  return <AssistantMessage message={message} />;
}
