import axiosInstance from './axiosInstance';

/**
 * Gửi câu hỏi tới AI trong một conversation.
 *
 * @param {string|number} conversationId
 * @param {{ question: string, documentIds?: number[] }} payload
 * @returns {Promise<{ answer: string, citations: CitationResponse[] }>}
 */
export const sendMessage = async (conversationId, { question, documentIds = [] }) => {
  const response = await axiosInstance.post(
    `/api/v1/conversations/${conversationId}/chat`,
    { question, documentIds },
    { timeout: 300000 } // 5 minutes timeout for local LLM responses
  );
  return response.data?.data ?? response.data;
};

/**
 * Lấy lịch sử chat của một conversation (sắp xếp cũ → mới).
 *
 * @param {string|number} conversationId
 * @returns {Promise<MessageResponse[]>}
 */
export const getMessages = async (conversationId) => {
  const response = await axiosInstance.get(
    `/api/v1/conversations/${conversationId}/messages`
  );
  return response.data?.data ?? response.data;
};

/**
 * Lấy danh sách các câu hỏi gợi ý từ tài liệu của cuộc trò chuyện.
 *
 * @param {string|number} conversationId
 * @returns {Promise<string[]>}
 */
export const getSuggestedQuestions = async (conversationId) => {
  const response = await axiosInstance.get(
    `/api/v1/conversations/${conversationId}/suggested-questions`
  );
  return response.data?.data ?? response.data;
};
