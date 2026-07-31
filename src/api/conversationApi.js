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
 * @param {{ title: string, provider: string, model?: string, temperature?: number, maxTokens?: number, promptTemplate?: string }} payload
 * @returns {Promise<Object>} Conversation vừa tạo
 */
export const createConversation = async (payload) => {
  const response = await axiosInstance.post('/api/v1/conversations', payload);
  return response.data?.data ?? response.data;
};

/**
 * Cập nhật cuộc trò chuyện (tiêu đề, cấu hình, mô hình AI)
 * @param {string|number} id - Conversation ID
 * @param {{ title: string, provider?: string, model?: string, temperature?: number, maxTokens?: number, promptTemplate?: string }} payload
 * @returns {Promise<Object>} Conversation sau khi cập nhật
 */
export const updateConversation = async (id, payload) => {
  const response = await axiosInstance.put(`/api/v1/conversations/${id}`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Lấy danh sách các AI Providers đang hoạt động
 * @returns {Promise<Array<{ id: string, displayName: string, enabled: boolean }>>} Danh sách AI Providers
 */
export const getProviders = async () => {
  const response = await axiosInstance.get('/api/v1/ai/providers');
  return response.data?.data ?? response.data;
};

/**
 * Lấy danh sách các models khả dụng theo Provider
 * @param {string} provider - Tên provider (ví dụ: OLLAMA, GEMINI)
 * @returns {Promise<string[]>} Danh sách mô hình
 */
export const getProviderModels = async (provider) => {
  if (!provider) return [];
  const response = await axiosInstance.get(`/api/v1/ai/providers/${provider}/models`);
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
