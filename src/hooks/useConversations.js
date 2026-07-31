import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import * as conversationApi from '../api/conversationApi';

const CONVERSATIONS_QUERY_KEY = ['conversations'];

/**
 * Custom hook quản lý danh sách conversations (CRUD + React Query)
 */
export function useConversations() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { conversationId: activeConversationId } = useParams();

  // ─── Fetch danh sách conversations ───────────────────────────────────────
  const {
    data: conversations = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: CONVERSATIONS_QUERY_KEY,
    queryFn: conversationApi.getConversations,
    staleTime: 30_000,
    retry: 1,
  });

  // ─── Tạo conversation mới ─────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: conversationApi.createConversation,
    onSuccess: (newConversation) => {
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY });
      // Chuyển hướng sang conversation mới
      if (newConversation?.id) {
        navigate(`/chat/${newConversation.id}`);
      }
    },
    onError: (err) => {
      const message = err?.response?.data?.message || 'Không thể tạo cuộc trò chuyện';
      const correlationHint = err.correlationId ? ` (Mã yêu cầu: ${err.correlationId})` : '';
      toast.error(`${message}${correlationHint}`);
    },
  });

  // ─── Đổi tên conversation ─────────────────────────────────────────────────
  const updateMutation = useMutation({
    mutationFn: ({ id, ...payload }) => conversationApi.updateConversation(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY });
      toast.success('Đã cập nhật cuộc trò chuyện');
    },
    onError: (err) => {
      const message = err?.response?.data?.message || 'Không thể cập nhật cuộc trò chuyện';
      const correlationHint = err.correlationId ? ` (Mã yêu cầu: ${err.correlationId})` : '';
      toast.error(`${message}${correlationHint}`);
    },
  });

  // ─── Xóa conversation ─────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: conversationApi.deleteConversation,
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY });
      // Nếu đang xem conversation bị xóa → chuyển về /chat
      if (String(deletedId) === String(activeConversationId)) {
        navigate('/chat');
      }
    },
    onError: (err) => {
      const message = err?.response?.data?.message || 'Không thể xóa cuộc trò chuyện';
      const correlationHint = err.correlationId ? ` (Mã yêu cầu: ${err.correlationId})` : '';
      toast.error(`${message}${correlationHint}`);
    },
  });

  return {
    // Data
    conversations,
    isLoading,
    isError,
    error,

    // Mutations
    createConversation: createMutation.mutate,
    isCreating: createMutation.isPending,

    updateConversation: updateMutation.mutate,
    isUpdating: updateMutation.isPending,

    deleteConversation: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
}

/**
 * Custom hook lấy danh sách các AI Providers đang hoạt động
 */
export function useProviders() {
  return useQuery({
    queryKey: ['providers'],
    queryFn: conversationApi.getProviders,
    staleTime: 10 * 60_000, // 10 phút
    retry: 1,
  });
}

/**
 * Custom hook lấy danh sách các mô hình khả dụng theo Provider
 * @param {string} provider - Tên provider
 */
export function useProviderModels(provider) {
  return useQuery({
    queryKey: ['provider-models', provider],
    queryFn: () => conversationApi.getProviderModels(provider),
    enabled: !!provider,
    staleTime: 5 * 60_000, // 5 phút
    retry: 1,
  });
}
