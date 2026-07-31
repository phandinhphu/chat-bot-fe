import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import * as chatApi from '../api/chatApi';
import { API_BASE_URL } from '../utils/constants';

/**
 * Custom hook quản lý chat state cho một conversation.
 *
 * @param {string|number|undefined} conversationId
 */
export function useChat(conversationId) {
  const queryClient = useQueryClient();
  const queryKey = ['messages', conversationId];
  const [isSending, setIsSending] = useState(false);
  const abortControllerRef = useRef(null);

  // Hủy stream đang hoạt động khi component unmount hoặc conversationId thay đổi
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [conversationId]);

  // ─── Fetch lịch sử tin nhắn ────────────────────────────────────────────────
  const {
    data: messages = [],
    isLoading: isLoadingHistory,
    isError: isHistoryError,
  } = useQuery({
    queryKey,
    queryFn: () => chatApi.getMessages(conversationId),
    enabled: !!conversationId,
    staleTime: 0, // Always fresh — messages change frequently
  });

  // ─── Gửi câu hỏi (Hỗ trợ cả SSE stream và REST) ─────────────────────────────
  const sendMessage = async ({ question, documentIds, useStream = true }) => {
    if (isSending) return;

    setIsSending(true);

    // Hủy các refetch đang chờ để tránh ghi đè dữ liệu tạm thời (optimistic update)
    await queryClient.cancelQueries({ queryKey });

    const previousMessages = queryClient.getQueryData(queryKey) || [];

    const userMessageId = `user-${Date.now()}`;
    const assistantMessageId = `assistant-${Date.now()}`;

    // Tạo tin nhắn user tạm thời
    const newUserMessage = {
      id: userMessageId,
      role: 'USER',
      content: question,
      createdAt: new Date().toISOString(),
    };

    // Tạo tin nhắn assistant trống để hiển thị hiệu ứng gõ chữ
    const newAssistantMessage = {
      id: assistantMessageId,
      role: 'ASSISTANT',
      content: '',
      citations: [],
      createdAt: new Date().toISOString(),
    };

    queryClient.setQueryData(queryKey, [...previousMessages, newUserMessage, newAssistantMessage]);

    // CHẾ ĐỘ 1: Gửi thông thường qua REST API (không stream)
    if (!useStream) {
      try {
        const response = await chatApi.sendMessage(conversationId, { question, documentIds });

        queryClient.setQueryData(queryKey, (old) => {
          return (old ?? []).map((msg) => {
            if (msg.id === assistantMessageId) {
              return {
                ...msg,
                content: response.answer,
                citations: response.citations ?? [],
              };
            }
            return msg;
          });
        });

        await queryClient.invalidateQueries({ queryKey });
        await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      } catch (err) {
        queryClient.setQueryData(queryKey, previousMessages);
        const correlationId = err.correlationId || err.response?.headers?.['x-correlation-id'];
        const message = err.response?.data?.message || 'Gửi tin nhắn thất bại';
        const correlationHint = correlationId ? ` (Mã yêu cầu: ${correlationId})` : '';
        toast.error(`${message}${correlationHint}`);
      } finally {
        setIsSending(false);
      }
      return;
    }

    // CHẾ ĐỘ 2: Gửi dạng luồng (SSE Stream)
    const token = localStorage.getItem('accessToken');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let fullAnswer = '';
    let citations = [];

    try {
      const url = `${API_BASE_URL}/api/v1/conversations/${conversationId}/chat/stream`;

      await fetchEventSource(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify({ question, documentIds }),
        signal: controller.signal,
        openWhenHidden: true,

        async onopen(response) {
          if (!response.ok) {
            // Xử lý hết hạn token: tự động refresh 1 lần
            if (response.status === 401) {
              const storedRefreshToken = localStorage.getItem('refreshToken');
              if (storedRefreshToken) {
                try {
                  const authApi = await import('../api/authApi');
                  const refreshResult = await authApi.refreshToken({ refreshToken: storedRefreshToken });
                  const newAccessToken = refreshResult?.data?.accessToken || refreshResult?.accessToken;
                  if (newAccessToken) {
                    localStorage.setItem('accessToken', newAccessToken);
                    throw new Error('TOKEN_REFRESHED');
                  }
                } catch (refreshErr) {
                  localStorage.removeItem('accessToken');
                  localStorage.removeItem('refreshToken');
                  localStorage.removeItem('user');
                  window.dispatchEvent(new Event('auth:logout'));
                  throw new Error('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.', { cause: refreshErr });
                }
              }
            }

            const correlationId = response.headers.get('x-correlation-id');
            const error = new Error(`Yêu cầu thất bại với mã trạng thái ${response.status}`);
            if (correlationId) error.correlationId = correlationId;
            throw error;
          }
        },

        onmessage(event) {
          try {
            const data = JSON.parse(event.data);

            // Nhận trích dẫn (citations) từ sự kiện đầu tiên
            if (data.citations && data.citations.length > 0) {
              citations = data.citations;
              queryClient.setQueryData(queryKey, (old) => {
                return (old ?? []).map((msg) => {
                  if (msg.id === assistantMessageId) {
                    return { ...msg, citations };
                  }
                  return msg;
                });
              });
            }

            // Cộng dồn nội dung câu trả lời
            if (data.answer) {
              fullAnswer += data.answer;
              queryClient.setQueryData(queryKey, (old) => {
                return (old ?? []).map((msg) => {
                  if (msg.id === assistantMessageId) {
                    return { ...msg, content: fullAnswer };
                  }
                  return msg;
                });
              });
            }
          } catch (jsonErr) {
            console.error('Lỗi phân tích cú pháp dữ liệu SSE:', jsonErr);
          }
        },

        onclose() {
          setIsSending(false);
          abortControllerRef.current = null;
          // Đồng bộ lại tin nhắn thực tế từ DB và tải lại sidebar tiêu đề
          queryClient.invalidateQueries({ queryKey });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        },

        onerror(err) {
          console.log('SSE error:', err);
          throw err;
        }
      });

    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Stream đã được hủy.');
        return;
      }

      // Nếu token vừa được refresh, thử gửi lại tin nhắn
      // if (err.message === 'TOKEN_REFRESHED') {
      //   setIsSending(false);
      //   return sendMessage({ question, documentIds, useStream });
      // }

      // Khôi phục lại lịch sử chat trước khi lỗi
      queryClient.setQueryData(queryKey, previousMessages);

      const correlationId = err.correlationId || err.response?.headers?.['x-correlation-id'];
      const message = err.message || 'Gửi tin nhắn thất bại';
      const correlationHint = correlationId ? ` (Mã yêu cầu: ${correlationId})` : '';

      if (message.includes('status 500') || message.includes('trạng thái 500')) {
        toast.error(`Có lỗi xảy ra từ máy chủ. Vui lòng thử lại sau.${correlationHint}`);
      } else {
        toast.error(`${message}${correlationHint}`);
      }

      setIsSending(false);
      abortControllerRef.current = null;
    }
  };

  return {
    messages,
    isLoadingHistory,
    isHistoryError,
    sendMessage,
    isSending,
  };
}

/**
 * Custom hook lấy các câu hỏi gợi ý cho một conversation
 *
 * @param {string|number|undefined} conversationId
 * @param {boolean} enabled - Chỉ chạy khi có tài liệu READY
 */
export function useSuggestedQuestions(conversationId, enabled = false) {
  return useQuery({
    queryKey: ['suggested-questions', conversationId],
    queryFn: () => chatApi.getSuggestedQuestions(conversationId),
    enabled: enabled && !!conversationId,
    staleTime: 60_000, // 1 phút cache
  });
}
