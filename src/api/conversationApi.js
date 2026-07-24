import axiosInstance from './axiosInstance';

/**
 * Lấy danh sách tất cả conversations của user hiện tại
 * @returns {Promise<Array>} Danh sách conversations
 */
export const getConversations = async () => {
  const response = await axiosInstance.get('/api/v1/conversations');
  return response.data?.data ?? response.data;
};

/**
 * Tạo conversation mới
 * @param {{ title: string, modelName?: string, temperature?: number, maxTokens?: number, promptTemplate?: string }} payload
 * @returns {Promise<Object>} Conversation vừa tạo
 */
export const createConversation = async (payload) => {
  const response = await axiosInstance.post('/api/v1/conversations', payload);
  return response.data?.data ?? response.data;
};

/**
 * Cập nhật cuộc trò chuyện (tiêu đề, cấu hình, mô hình AI)
 * @param {string|number} id - Conversation ID
 * @param {{ title: string, modelName?: string, temperature?: number, maxTokens?: number, promptTemplate?: string }} payload
 * @returns {Promise<Object>} Conversation sau khi cập nhật
 */
export const updateConversation = async (id, payload) => {
  const response = await axiosInstance.put(`/api/v1/conversations/${id}`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Lấy danh sách các mô hình Ollama đang có sẵn trên máy chủ
 * @returns {Promise<string[]>} Danh sách mô hình
 */
export const getModels = async () => {
  const response = await axiosInstance.get('/api/v1/models');
  return response.data?.data ?? response.data;
};

/**
 * Xóa conversation (cascade delete)
 * @param {string|number} id - Conversation ID
 * @returns {Promise<void>}
 */
export const deleteConversation = async (id) => {
  const response = await axiosInstance.delete(`/api/v1/conversations/${id}`);
  return response.data;
};
