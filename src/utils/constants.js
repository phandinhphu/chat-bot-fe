export const MAX_CONVERSATIONS = 10;
export const MAX_FILES_PER_CONVERSATION = 10;
export const MAX_FILE_SIZE_MB = 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/jpg',
];

export const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.png', '.jpg', '.jpeg'];

export const POLL_INTERVAL_MS = 3000;
export const MAX_POLL_DURATION_MS = 120000;

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
