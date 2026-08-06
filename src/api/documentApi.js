import axiosInstance from './axiosInstance';

/**
 * Upload a document to a conversation.
 * Uses multipart/form-data — do NOT set Content-Type manually.
 *
 * @param {string|number} conversationId
 * @param {File} file
 * @param {(progressEvent: import('axios').AxiosProgressEvent) => void} [onProgress]
 */
export const uploadDocument = (conversationId, file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  return axiosInstance
    .post(`/api/v1/conversations/${conversationId}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onProgress,
    })
    .then((res) => res.data);
};

/**
 * Fetch all documents belonging to a conversation.
 *
 * @param {string|number} conversationId
 */
export const getDocuments = (conversationId) =>
  axiosInstance
    .get(`/api/v1/conversations/${conversationId}/documents`)
    .then((res) => res.data);

/**
 * Delete a document by its ID.
 *
 * @param {string|number} documentId
 */
export const deleteDocument = (documentId) =>
  axiosInstance
    .delete(`/api/v1/documents/${documentId}`)
    .then((res) => res.data);

/**
 * Lấy bản tóm tắt của tài liệu.
 *
 * @param {string|number} documentId
 */
export const getDocumentSummary = (documentId) =>
  axiosInstance
    .get(`/api/v1/documents/${documentId}/summary`)
    .then((res) => res.data);

/**
 * Upload nhiều tài liệu cùng lúc (batch) vào một conversation.
 * Uses multipart/form-data — do NOT set Content-Type manually.
 *
 * @param {string|number} conversationId
 * @param {File[]} files
 * @param {(progressEvent: import('axios').AxiosProgressEvent) => void} [onProgress]
 */
export const uploadDocumentsBatch = (conversationId, files, onProgress) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));

  return axiosInstance
    .post(`/api/v1/conversations/${conversationId}/documents/batch`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onProgress,
    })
    .then((res) => res.data);
};

/**
 * Chạy lại quy trình RAG (re-index) cho một tài liệu.
 *
 * @param {string|number} documentId
 */
export const reindexDocument = (documentId) =>
  axiosInstance
    .post(`/api/v1/documents/${documentId}/reindex`)
    .then((res) => res.data);

/**
 * Chạy lại quy trình RAG (re-index) cho toàn bộ tài liệu trong một conversation.
 *
 * @param {string|number} conversationId
 */
export const reindexConversationDocuments = (conversationId) =>
  axiosInstance
    .post(`/api/v1/conversations/${conversationId}/documents/reindex`)
    .then((res) => res.data);
