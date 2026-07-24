import axiosInstance from './axiosInstance';

/**
 * @param {{ username: string, email: string, password: string }} data
 * @returns {Promise} Response data: { success, message, data: { accessToken, refreshToken, tokenType, username, email } }
 */
export const register = (data) =>
  axiosInstance.post('/api/v1/auth/register', data).then((res) => res.data);

/**
 * @param {{ email: string, password: string }} data
 * @returns {Promise} Response data: { success, message, data: { accessToken, refreshToken, tokenType, username, email } }
 */
export const login = (data) =>
  axiosInstance.post('/api/v1/auth/login', data).then((res) => res.data);

/**
 * @param {{ refreshToken: string }} data
 * @returns {Promise} Response data: { success, message, data: { accessToken, refreshToken, tokenType, username, email } }
 */
export const refreshToken = (data) =>
  axiosInstance.post('/api/v1/auth/refresh', data).then((res) => res.data);

/**
 * @param {{ refreshToken: string }} data
 * @returns {Promise}
 */
export const logout = (data) =>
  axiosInstance.post('/api/v1/auth/logout', data).then((res) => res.data);
