import dayjs from 'dayjs';

/**
 * Format ISO timestamp string using dayjs
 * @param {string|Date} dateInput
 * @param {string} formatStr Default: "HH:mm · DD/MM/YYYY"
 * @returns {string}
 */
export function formatDate(dateInput, formatStr = 'HH:mm · DD/MM/YYYY') {
  if (!dateInput) return '';
  return dayjs(dateInput).format(formatStr);
}

/**
 * Format short date (e.g. "20/07")
 * @param {string|Date} dateInput
 * @returns {string}
 */
export function formatShortDate(dateInput) {
  if (!dateInput) return '';
  return dayjs(dateInput).format('DD/MM');
}
