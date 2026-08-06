import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  deleteDocument,
  getDocuments,
  reindexConversationDocuments,
  reindexDocument,
  uploadDocument,
  uploadDocumentsBatch,
} from '../api/documentApi';
import { POLL_INTERVAL_MS } from '../utils/constants';

/**
 * Custom hook quản lý tài liệu trong một conversation.
 *
 * @param {string|number|undefined} conversationId
 */
export function useDocuments(conversationId) {
  const queryClient = useQueryClient();
  const queryKey = ['documents', conversationId];

  // ─── Fetch danh sách tài liệu ───────────────────────────────────────────────
  const {
    data: documents,
    isLoading,
    isError,
  } = useQuery({
    queryKey,
    queryFn: () => getDocuments(conversationId),
    enabled: !!conversationId,
    staleTime: 30_000,
    refetchInterval: (query) => {
      const response = query.state.data;
      const docs = response?.data;
      if (!docs || !Array.isArray(docs)) return false;
      const hasProcessing = docs.some(
        (d) => d.status === 'UPLOADED' || d.status === 'PROCESSING'
      );
      return hasProcessing ? POLL_INTERVAL_MS : false;
    },
    refetchIntervalInBackground: false,
  });

  const prevStatusesRef = useRef({});

  useEffect(() => {
    const docs = documents?.data;
    if (!docs || !Array.isArray(docs)) {
      prevStatusesRef.current = {};
      return;
    }

    const newStatuses = {};
    docs.forEach((doc) => {
      const prevStatus = prevStatusesRef.current[doc.id];
      if (prevStatus && prevStatus !== doc.status) {
        if (
          (prevStatus === 'UPLOADED' || prevStatus === 'PROCESSING') &&
          doc.status === 'READY'
        ) {
          toast.success(`Tài liệu "${doc.fileName}" đã sẵn sàng!`);
          queryClient.invalidateQueries({ queryKey: ['suggested-questions', conversationId] });
        } else if (
          (prevStatus === 'UPLOADED' || prevStatus === 'PROCESSING') &&
          doc.status === 'FAILED'
        ) {
          toast.error(`Xử lý "${doc.fileName}" thất bại. Vui lòng xóa và upload lại.`);
        }
      }
      newStatuses[doc.id] = doc.status;
    });

    prevStatusesRef.current = newStatuses;
  }, [documents]);

  // ─── Upload mutation ─────────────────────────────────────────────────────────
  const uploadMutation = useMutation({
    mutationFn: ({ file, onProgress }) =>
      uploadDocument(conversationId, file, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      const status = error?.response?.status;
      const message = error?.response?.data?.message || '';

      if (status === 400) {
        if (message.toLowerCase().includes('empty')) {
          toast.error('Vui lòng chọn file');
        } else if (
          message.toLowerCase().includes('size') ||
          message.toLowerCase().includes('10')
        ) {
          toast.error('File vượt quá giới hạn 10 MB');
        } else if (
          message.toLowerCase().includes('format') ||
          message.toLowerCase().includes('type')
        ) {
          toast.error('Định dạng không hỗ trợ. Chỉ chấp nhận PDF, DOCX, TXT, PNG, JPG, JPEG');
        } else if (
          message.toLowerCase().includes('limit') ||
          message.toLowerCase().includes('10')
        ) {
          toast.error('Conversation đã đạt giới hạn 10 tài liệu');
        } else {
          toast.error(message || 'Upload thất bại');
        }
      } else if (status === 409) {
        toast.error(message || 'Tài liệu đã tồn tại trong cuộc trò chuyện này');
      } else if (status === 403) {
        toast.error('Bạn không có quyền thực hiện thao tác này');
      } else {
        toast.error(message || 'Có lỗi xảy ra khi upload tài liệu');
      }
    },
  });

  // ─── Batch upload mutation ───────────────────────────────────────────────────
  const batchUploadMutation = useMutation({
    mutationFn: ({ files, onProgress }) =>
      uploadDocumentsBatch(conversationId, files, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      const status = error?.response?.status;
      const message = error?.response?.data?.message || '';

      if (status === 400) {
        if (message.toLowerCase().includes('size')) {
          toast.error('Một hoặc nhiều file vượt quá giới hạn 10 MB');
        } else if (
          message.toLowerCase().includes('format') ||
          message.toLowerCase().includes('type')
        ) {
          toast.error('Có file không đúng định dạng. Chỉ chấp nhận PDF, DOCX, TXT, PNG, JPG, JPEG');
        } else if (message.toLowerCase().includes('limit')) {
          toast.error('Conversation đã đạt giới hạn tài liệu');
        } else {
          toast.error(message || 'Upload thất bại');
        }
      } else if (status === 409) {
        toast.error(message || 'Một hoặc nhiều tài liệu đã tồn tại trong cuộc trò chuyện này');
      } else if (status === 403) {
        toast.error('Bạn không có quyền thực hiện thao tác này');
      } else {
        toast.error(message || 'Có lỗi xảy ra khi upload tài liệu');
      }
    },
  });

  // ─── Delete mutation ─────────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (documentId) => deleteDocument(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['suggested-questions', conversationId] });
      toast.success('Đã xóa tài liệu');
    },
    onError: (error) => {
      const message = error?.response?.data?.message;
      toast.error(message || 'Có lỗi xảy ra khi xóa tài liệu');
    },
  });

  // ─── Re-index document mutation ──────────────────────────────────────────────
  const reindexMutation = useMutation({
    mutationFn: (documentId) => reindexDocument(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success('Đã bắt đầu đánh mục lại tài liệu');
    },
    onError: (error) => {
      const status = error?.response?.status;
      const message = error?.response?.data?.message;
      if (status === 400) {
        toast.error(message || 'Tài liệu đang được xử lý, vui lòng chờ');
      } else if (status === 403) {
        toast.error('Bạn không có quyền thực hiện thao tác này');
      } else {
        toast.error(message || 'Có lỗi xảy ra khi đánh mục lại tài liệu');
      }
    },
  });

  // ─── Re-index all documents mutation ─────────────────────────────────────────
  const reindexAllMutation = useMutation({
    mutationFn: () => reindexConversationDocuments(conversationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success('Đã bắt đầu đánh mục lại tất cả tài liệu');
    },
    onError: (error) => {
      const status = error?.response?.status;
      const message = error?.response?.data?.message;
      if (status === 400) {
        toast.error(message || 'Có tài liệu đang được xử lý, vui lòng chờ');
      } else if (status === 403) {
        toast.error('Bạn không có quyền thực hiện thao tác này');
      } else {
        toast.error(message || 'Có lỗi xảy ra khi đánh mục lại tài liệu');
      }
    },
  });

  return {
    documents,
    isLoading,
    isError,
    uploadMutation,
    batchUploadMutation,
    deleteMutation,
    reindexMutation,
    reindexAllMutation,
  };
}
