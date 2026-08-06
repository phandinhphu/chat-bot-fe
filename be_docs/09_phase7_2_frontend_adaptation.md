# Tài liệu Tích hợp Frontend - Phase 7.2: Nâng cao Quản lý Tài liệu (Upload Batch, Reindex, Trùng lặp, Số trang)

Tài liệu này hướng dẫn đội ngũ Frontend cập nhật giao diện, tích hợp các API và xử lý dữ liệu mới được phát triển trong **Phase 7.2** thuộc Backend.

---

## 1. Tải lên nhiều tài liệu cùng lúc (Multiple File Upload)

Thay vì chỉ hỗ trợ tải lên từng tệp tin riêng lẻ, Backend hiện cung cấp thêm một đầu điểm API hỗ trợ tải lên đồng thời nhiều tệp tin (Batch Upload) trong cùng một yêu cầu.

### 1.1. Chi tiết API
- **API**: `POST /api/v1/conversations/{conversationId}/documents/batch`
- **Headers**:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Content-Type: multipart/form-data`
- **Request Body (Form Data)**:
  - **`files`**: Mảng tệp tin (MultipartFile[]). Cần truyền các file vào chung một key tên là `files`.

### 1.2. Phản hồi mẫu (Success 201 Created)
Trả về danh sách thông tin siêu dữ liệu (metadata) của các tài liệu được tải lên thành công:
```json
{
  "success": true,
  "message": "Documents uploaded successfully",
  "data": [
    {
      "id": 42,
      "title": "bao_cao_tai_chinh.pdf",
      "fileName": "bao_cao_tai_chinh.pdf",
      "fileSize": 1524320,
      "contentType": "application/pdf",
      "status": "PROCESSING",
      "summary": null,
      "uploadedAt": "2026-08-05T11:05:00+07:00"
    },
    {
      "id": 43,
      "title": "huong_dan_su_dung.docx",
      "fileName": "huong_dan_su_dung.docx",
      "fileSize": 345600,
      "contentType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "status": "PROCESSING",
      "summary": null,
      "uploadedAt": "2026-08-05T11:05:01+07:00"
    }
  ]
}
```

### 1.3. Các ràng buộc cần lưu ý
- Hệ thống sẽ kiểm tra giới hạn dung lượng tệp tin cấu hình (`app.upload.max-file-size-bytes`) và số lượng tệp tối đa trong một hội thoại (`app.upload.max-files-per-conversation`).
- Nếu số lượng file hiện tại cộng với số lượng file đang upload vượt quá giới hạn hoặc có file không đúng định dạng hỗ trợ, Backend sẽ trả về lỗi **`400 Bad Request`** cho toàn bộ yêu cầu (giao dịch dạng all-or-nothing).

---

## 2. Phát hiện tài liệu trùng lặp (Duplicate Detection)

Để tối ưu hóa không gian lưu trữ và tránh sinh các vector trùng lặp làm giảm chất lượng tìm kiếm, hệ thống thực hiện kiểm tra nội dung tệp tin bằng mã băm SHA-256 trước khi lưu.

- **Phạm vi kiểm tra**: Trùng lặp trong **cùng một phòng trò chuyện (Conversation)**.
- **Phản hồi lỗi**: Khi tải lên tệp tin trùng lặp (bằng cả API đơn lẻ và API batch), Backend sẽ từ chối và trả về HTTP Status Code **`409 Conflict`**.
- **Cấu trúc phản hồi lỗi (409 Conflict)**:
```json
{
  "success": false,
  "message": "A document with the exact same content already exists in this conversation."
}
```
*Hoặc đối với upload hàng loạt (batch):*
```json
{
  "success": false,
  "message": "File 'bao_cao_cu.pdf' is a duplicate of an existing file in this conversation."
}
```

### Ảnh hưởng tới Frontend:
- Frontend cần bắt mã lỗi `409` khi thực hiện tải lên tài liệu để thông báo rõ ràng cho người dùng (ví dụ: hiển thị Toast "Tài liệu này đã tồn tại trong cuộc trò chuyện này").

---

## 3. Đánh mục lại tài liệu (Re-index Document)

Hỗ trợ chạy lại quy trình RAG ngầm (Trích xuất văn bản -> Dọn dẹp -> Chia chunk -> Nhúng vector) cho các tài liệu có trạng thái `FAILED` hoặc cần cập nhật lại dữ liệu.

### 3.1. Re-index một tài liệu duy nhất
- **API**: `POST /api/v1/documents/{documentId}/reindex`
- **Authorization**: Người yêu cầu phải là chủ sở hữu của cuộc hội thoại chứa tài liệu này.
- **Phản hồi mẫu (Success 200 OK)**:
```json
{
  "success": true,
  "message": "Document re-indexing triggered successfully"
}
```

### 3.2. Re-index toàn bộ tài liệu trong cuộc hội thoại
- **API**: `POST /api/v1/conversations/{conversationId}/documents/reindex`
- **Phản hồi mẫu (Success 200 OK)**:
```json
{
  "success": true,
  "message": "Conversation documents re-indexing triggered successfully"
}
```

### Ảnh hưởng tới Frontend:
- Khi yêu cầu re-index thành công, trạng thái của tài liệu sẽ chuyển thành **`PROCESSING`**.
- Frontend nên cập nhật trạng thái hiển thị của tài liệu trên giao diện sang trạng thái chờ xử lý (Loading/Processing) và có thể thực hiện polling hoặc làm mới danh sách tài liệu để lấy trạng thái mới nhất (`READY` hoặc `FAILED`).
- Nếu tài liệu đang ở trạng thái `PROCESSING`, việc cố gắng re-index tiếp sẽ trả về lỗi **`400 Bad Request`** kèm thông báo `"Document is currently being processed."`.

---

## 4. Số trang trong trích dẫn (Assign Page Number to Chunk)

Quy trình RAG cải tiến đã hỗ trợ chia nhỏ tài liệu theo từng trang vật lý (đặc biệt đối với định dạng PDF thông thường và các trang PDF quét ảnh chạy qua OCR).

### 4.1. Ảnh hưởng tới Dữ liệu trích dẫn
Trường `pageNumber` trong các trích dẫn tài liệu tham khảo (`citations`) trả về qua API chat thông thường hoặc API streaming (SSE) hiện tại sẽ chứa thông tin số trang thực tế (bắt đầu từ 1) thay vì bị `null` như trước đây.

#### Trích dẫn mẫu trong API Response:
```json
"citations": [
  {
    "documentId": 42,
    "documentTitle": "bao_cao_tai_chinh.pdf",
    "pageNumber": 3,
    "chunkIndex": 2,
    "content": "Doanh thu quý 2 tăng trưởng vượt bậc..."
  }
]
```

### Ảnh hưởng tới Frontend:
- Tại khung hiển thị nguồn tham khảo (Citations/References) dưới mỗi câu trả lời của AI, Frontend nên hiển thị thêm thông tin số trang để tăng tính xác thực và giúp người dùng tra cứu nhanh chóng.
- **Gợi ý hiển thị UI**: `Tên_tài_liệu.pdf - Trang {pageNumber}` (Ví dụ: `bao_cao_tai_chinh.pdf - Trang 3`).
- Đối với các tài liệu không phân trang rõ ràng (như TXT, DOCX), trường `pageNumber` mặc định sẽ trả về giá trị là `1`.
