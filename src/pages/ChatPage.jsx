import { useParams } from 'react-router-dom';
import { AlertTriangle, MessageSquare, Sparkles, Upload } from 'lucide-react';
import { useDocuments } from '../hooks/useDocuments';
import { useChat, useSuggestedQuestions } from '../hooks/useChat';
import DocumentPanel from '../components/document/DocumentPanel';
import MessageList from '../components/chat/MessageList';
import ChatInput from '../components/chat/ChatInput';

/**
 * Màn hình Welcome khi chưa chọn conversation
 */
function WelcomeScreen() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 px-4 text-center">
      {/* Gradient icon */}
      <div className="relative">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 shadow-lg">
          <Sparkles className="h-10 w-10 text-primary" />
        </div>
        <div className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
          <span className="text-[10px] font-bold">AI</span>
        </div>
      </div>

      {/* Headline */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Chào mừng đến với AI RAG Chatbot
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground leading-relaxed">
          Tải lên tài liệu của bạn và đặt câu hỏi. AI sẽ trả lời dựa trên nội dung tài liệu.
        </p>
      </div>

      {/* Steps */}
      <div className="flex flex-col gap-3 text-left w-full max-w-xs">
        <StepItem
          icon={<MessageSquare className="h-4 w-4" />}
          step="1"
          text="Tạo cuộc trò chuyện mới từ thanh bên trái"
        />
        <StepItem
          icon={<Upload className="h-4 w-4" />}
          step="2"
          text="Tải lên tài liệu PDF, DOCX, TXT hoặc ảnh PNG/JPG"
        />
        <StepItem
          icon={<Sparkles className="h-4 w-4" />}
          step="3"
          text="Đặt câu hỏi và nhận câu trả lời từ AI"
        />
      </div>
    </div>
  );
}

function StepItem({ icon, step, text }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="flex-1 pt-0.5">
        <span className="text-xs font-medium text-muted-foreground">Bước {step}</span>
        <p className="text-sm text-foreground">{text}</p>
      </div>
    </div>
  );
}

/**
 * Màn hình Conversation đã chọn — Phase 6 Chat Interface
 */
function ConversationView({ conversationId }) {
  const { documents } = useDocuments(conversationId);
  const { messages, isLoadingHistory, isSending, sendMessage } = useChat(conversationId);

  const docsList = documents?.data || [];

  const hasProcessing = docsList.some(
    (d) => d.status === 'UPLOADED' || d.status === 'PROCESSING'
  );

  const readyDocuments = docsList.filter((d) => d.status === 'READY');
  const hasReadyDocs = readyDocuments.length > 0;

  const { data: suggestedQuestions = [] } = useSuggestedQuestions(
    conversationId,
    hasReadyDocs
  );

  const handleSend = (question, documentIds, useStream) => {
    sendMessage({ question, documentIds, useStream });
  };

  return (
    <div className="flex h-full flex-col">
      {/* Document panel */}
      <DocumentPanel conversationId={conversationId} />

      {/* Processing warning banner */}
      {hasProcessing && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-600 dark:text-amber-400 py-2 px-4 text-xs flex items-center gap-2 justify-center font-medium shrink-0">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 animate-pulse" />
          <span>Một số tài liệu đang được xử lý và chưa thể được dùng để trả lời</span>
        </div>
      )}

      {/* Message list — flex-1 scrollable */}
      <MessageList
        messages={messages}
        isLoadingHistory={isLoadingHistory}
        isSending={isSending}
      />

      {/* Chat input — fixed at bottom */}
      <ChatInput
        onSend={handleSend}
        isSending={isSending}
        readyDocuments={readyDocuments}
        suggestedQuestions={suggestedQuestions}
      />
    </div>
  );
}

/**
 * ChatPage — điều phối giữa WelcomeScreen và ConversationView
 */
export default function ChatPage() {
  const { conversationId } = useParams();

  return (
    <div className="h-full overflow-hidden">
      {conversationId ? (
        <ConversationView conversationId={conversationId} />
      ) : (
        <WelcomeScreen />
      )}
    </div>
  );
}
