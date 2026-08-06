import { CloudUpload, FileWarning, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import {
  ALLOWED_MIME_TYPES,
  MAX_FILES_PER_CONVERSATION,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
} from '../../utils/constants';

/**
 * Dropzone để upload tài liệu vào một conversation.
 * Hỗ trợ upload đơn lẻ (1 file) hoặc nhiều file cùng lúc (batch).
 *
 * @param {{
 *   uploadMutation: object,
 *   batchUploadMutation: object,
 *   documentCount: number,
 * }} props
 */
export default function DocumentUpload({ uploadMutation, batchUploadMutation, documentCount }) {
  const [uploadProgress, setUploadProgress] = useState(null); // null = không có upload đang chạy
  const [uploadingCount, setUploadingCount] = useState(null); // số file đang upload (1 = đơn lẻ)

  const remainingSlots = Math.max(0, MAX_FILES_PER_CONVERSATION - documentCount);
  const isDisabled =
    remainingSlots === 0 ||
    uploadMutation.isPending ||
    batchUploadMutation.isPending;

  const handleUpload = useCallback(
    (files) => {
      setUploadProgress(0);
      setUploadingCount(files.length);

      const onProgress = (evt) => {
        if (evt.total) {
          const pct = Math.round((evt.loaded / evt.total) * 100);
          setUploadProgress(pct);
        }
      };

      const onSettled = () => {
        setUploadProgress(null);
        setUploadingCount(null);
      };

      // 1 file → API đơn lẻ; nhiều file → API batch
      if (files.length === 1) {
        uploadMutation.mutate({ file: files[0], onProgress }, { onSettled });
      } else {
        batchUploadMutation.mutate({ files, onProgress }, { onSettled });
      }
    },
    [uploadMutation, batchUploadMutation]
  );

  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      // Xử lý các file bị từ chối bởi react-dropzone
      if (rejectedFiles.length > 0) {
        const rejection = rejectedFiles[0];
        const errorCode = rejection.errors?.[0]?.code;
        if (errorCode === 'file-too-large') {
          toast.error(`File vượt quá giới hạn ${MAX_FILE_SIZE_MB} MB`);
        } else if (errorCode === 'file-invalid-type') {
          toast.error('Định dạng không hỗ trợ. Chỉ chấp nhận PDF, DOCX, TXT, PNG, JPG, JPEG');
        } else {
          toast.error('File không hợp lệ');
        }
      }

      if (acceptedFiles.length === 0) return;

      // Double-check client-side MIME type & size, bỏ qua các file không hợp lệ
      const validFiles = acceptedFiles.filter(
        (file) =>
          ALLOWED_MIME_TYPES.includes(file.type) && file.size <= MAX_FILE_SIZE_BYTES
      );
      const invalidCount = acceptedFiles.length - validFiles.length;
      if (invalidCount > 0) {
        toast.error(
          `${invalidCount} file bị bỏ qua do sai định dạng hoặc vượt quá ${MAX_FILE_SIZE_MB} MB`
        );
      }

      if (validFiles.length === 0) return;

      handleUpload(validFiles);
    },
    [handleUpload]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
    },
    maxSize: MAX_FILE_SIZE_BYTES,
    maxFiles: Math.max(1, remainingSlots),
    disabled: isDisabled,
    multiple: true,
  });

  // ─── Đang upload → hiển thị progress ──────────────────────────────────────
  if (uploadProgress !== null) {
    return (
      <div className="px-3 py-3">
        <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Đang upload{uploadingCount > 1 ? ` ${uploadingCount} file` : ''}...
            </span>
            <span className="font-medium text-foreground">{uploadProgress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ─── Đã đủ số files ────────────────────────────────────────────────────────
  if (documentCount >= MAX_FILES_PER_CONVERSATION) {
    return (
      <div className="px-3 py-2">
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-800 dark:bg-amber-900/20">
          <FileWarning className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Đã đạt giới hạn {MAX_FILES_PER_CONVERSATION} tài liệu
          </p>
        </div>
      </div>
    );
  }

  // ─── Dropzone bình thường ──────────────────────────────────────────────────
  return (
    <div className="px-3 py-2">
      <div
        {...getRootProps()}
        id="document-dropzone"
        className={[
          'relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-colors',
          isDragActive && !isDragReject
            ? 'border-primary/70 bg-primary/5'
            : isDragReject
              ? 'border-destructive/70 bg-destructive/5'
              : 'border-border hover:border-primary/50 hover:bg-muted/40',
          isDisabled ? 'pointer-events-none opacity-50' : '',
        ].join(' ')}
      >
        <input {...getInputProps()} id="document-file-input" />

        {isDragReject ? (
          <>
            <X className="h-6 w-6 text-destructive" />
            <p className="text-xs font-medium text-destructive">
              Định dạng không được hỗ trợ
            </p>
          </>
        ) : (
          <>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isDragActive ? 'bg-primary/15' : 'bg-muted'
              }`}
            >
              <CloudUpload
                className={`h-4 w-4 transition-colors ${
                  isDragActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-foreground">
                {isDragActive ? 'Thả file vào đây' : 'Kéo thả hoặc click để chọn'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                PDF, DOCX, TXT, PNG, JPG, JPEG · Tối đa {MAX_FILE_SIZE_MB} MB/file ·{' '}
                {remainingSlots} file còn lại
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
