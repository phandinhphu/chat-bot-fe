# Phase 4 — Upload & Quản lý tài liệu

> Mọi API trong phase này đều yêu cầu **Authentication** (Bearer Token).  
> Người dùng chỉ quản lý được tài liệu trong **conversation của chính mình**.

---

## 1. Upload tài liệu

### API

```
POST /api/v1/conversations/{conversationId}/documents
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data
```

### Path Parameter

| Parameter        | Kiểu   | Mô tả                              |
|------------------|--------|------------------------------------|
| `conversationId` | Long   | ID conversation sẽ upload tài liệu |

### Form Data

| Field  | Kiểu          | Bắt buộc | Mô tả                     |
|--------|---------------|----------|---------------------------|
| `file` | MultipartFile | Có       | File cần upload           |

### Ví dụ gọi từ Frontend (Fetch API)

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch(`/api/v1/conversations/${conversationId}/documents`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`
    // KHÔNG set Content-Type — để browser tự set multipart/form-data với boundary
  },
  body: formData
});
```

### Response thành công (201 Created)

```json
{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "id": 10,
    "conversationId": 3,
    "title": "SpringBoot_Guide.pdf",
    "fileName": "SpringBoot_Guide.pdf",
    "fileSize": 2048576,
    "contentType": "application/pdf",
    "status": "UPLOADED",
    "uploadedAt": "2026-07-20T13:45:00+07:00"
  }
}
```

### Cấu trúc DocumentResponse

| Field            | Kiểu dữ liệu   | Mô tả                                                   |
|------------------|----------------|---------------------------------------------------------|
| `id`             | Long           | ID tài liệu                                             |
| `conversationId` | Long           | ID conversation chứa tài liệu                           |
| `title`          | String         | Tên tài liệu (= tên file gốc khi upload)               |
| `fileName`       | String         | Tên file gốc                                            |
| `fileSize`       | Long           | Kích thước file tính bằng **bytes**                    |
| `contentType`    | String         | MIME type của file                                      |
| `status`         | DocumentStatus | Trạng thái xử lý: `UPLOADED`, `PROCESSING`, `READY`, `FAILED` |
| `uploadedAt`     | OffsetDateTime | Thời điểm upload (ISO 8601 + timezone)                  |

### Validation Rules (File)

| Điều kiện                | Giới hạn                                       | Lỗi                                                           |
|--------------------------|------------------------------------------------|---------------------------------------------------------------|
| File không được rỗng     | —                                              | `"Uploaded file cannot be empty."`                           |
| Kích thước file          | Tối đa **10 MB** (10 × 1024 × 1024 bytes)     | `"File size exceeds the limit of 10 MB."`                    |
| Loại file (MIME type)    | Chỉ chấp nhận: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `text/plain` | `"File type '...' is not supported. Allowed types are: [...]"` |
| Số file tối đa mỗi conversation | Tối đa **10 files** mỗi conversation  | `"This conversation already has the maximum of 10 files."`   |

### Các MIME type được chấp nhận

| Định dạng | MIME Type                                                                  | Mô tả       |
|-----------|----------------------------------------------------------------------------|-------------|
| PDF       | `application/pdf`                                                          | File PDF    |
| DOCX      | `application/vnd.openxmlformats-officedocument.wordprocessingml.document`  | Word 2007+  |
| TXT       | `text/plain`                                                               | Plain text  |

> **Lưu ý cho Frontend:** Nên dùng thuộc tính `accept` trong input để lọc sơ bộ:
> ```html
> <input type="file" accept=".pdf,.docx,.txt" />
> ```
> Tuy nhiên, server vẫn validate lại bằng MIME type — Frontend không nên chỉ dựa vào `accept`.

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                                         | `message`                                              |
|-------------|----------------------------------------------------|--------------------------------------------------------|
| 400         | File rỗng                                          | `"Uploaded file cannot be empty."`                     |
| 400         | File quá 10 MB                                     | `"File size exceeds the limit of 10 MB."`              |
| 400         | Loại file không được hỗ trợ                        | `"File type '...' is not supported..."`                |
| 400         | Conversation đã có 10 files                        | `"This conversation already has the maximum of 10 files."` |
| 403         | Không phải chủ sở hữu conversation                | `"You do not have permission to access this conversation."` |
| 404         | Conversation không tồn tại                         | `"Conversation not found with id: {id}"`               |
| 401         | Không có token                                     | Unauthorized error                                     |

### Logic nghiệp vụ

1. Tìm Conversation theo `conversationId` → 404 nếu không có
2. Kiểm tra ownership → 403 nếu không phải chủ
3. Validate file (rỗng, kích thước, MIME type, số lượng giới hạn)
4. Lưu metadata vào DB với `status = UPLOADED`
5. Lưu file lên disk theo đường dẫn: `{conversationId}/{documentId}.{extension}`
6. Cập nhật `storagePath` trong DB
7. **Trigger xử lý bất đồng bộ** (async) → trả về response ngay lập tức
8. Response trả về với `status = "UPLOADED"` (chưa phải READY)

### Lưu ý quan trọng về Async Processing

> Upload API trả về **ngay lập tức** với `status = "UPLOADED"`.  
> Việc xử lý (extract text → chunk → embed) diễn ra **bất đồng bộ** ở background.  
> Frontend cần **polling** hoặc chờ để biết khi nào document đạt trạng thái `READY`.

**Gợi ý polling:**
```javascript
// Poll mỗi 2 giây, tối đa 60 giây
const pollStatus = async (documentId, conversationId) => {
  const maxAttempts = 30;
  for (let i = 0; i < maxAttempts; i++) {
    await sleep(2000);
    const docs = await getDocuments(conversationId);
    const doc = docs.find(d => d.id === documentId);
    if (doc?.status === 'READY') return 'READY';
    if (doc?.status === 'FAILED') return 'FAILED';
  }
  return 'TIMEOUT';
};
```

---

## 2. Lấy danh sách tài liệu

### API

```
GET /api/v1/conversations/{conversationId}/documents
Authorization: Bearer <accessToken>
```

### Path Parameter

| Parameter        | Kiểu   | Mô tả                 |
|------------------|--------|-----------------------|
| `conversationId` | Long   | ID conversation       |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Documents retrieved successfully",
  "data": [
    {
      "id": 10,
      "conversationId": 3,
      "title": "SpringBoot_Guide.pdf",
      "fileName": "SpringBoot_Guide.pdf",
      "fileSize": 2048576,
      "contentType": "application/pdf",
      "status": "READY",
      "uploadedAt": "2026-07-20T13:45:00+07:00"
    },
    {
      "id": 11,
      "conversationId": 3,
      "title": "JavaBasics.txt",
      "fileName": "JavaBasics.txt",
      "fileSize": 51200,
      "contentType": "text/plain",
      "status": "PROCESSING",
      "uploadedAt": "2026-07-20T13:50:00+07:00"
    }
  ]
}
```

### Logic nghiệp vụ

1. Tìm Conversation → 404 nếu không có
2. Kiểm tra ownership → 403 nếu không phải chủ
3. Lấy danh sách Documents thuộc conversation
4. Sắp xếp **mới nhất trước** (ORDER BY `created_at` DESC)

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                          | `message`                                                    |
|-------------|-------------------------------------|--------------------------------------------------------------|
| 403         | Không phải chủ sở hữu              | `"You do not have permission to access this conversation."`  |
| 404         | Conversation không tồn tại          | `"Conversation not found with id: {id}"`                     |
| 401         | Không có token                      | Unauthorized error                                           |

---

## 3. Xóa tài liệu

### API

```
DELETE /api/v1/documents/{documentId}
Authorization: Bearer <accessToken>
```

### Path Parameter

| Parameter    | Kiểu   | Mô tả              |
|--------------|--------|--------------------|
| `documentId` | Long   | ID tài liệu cần xóa |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Document deleted successfully",
  "data": null
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                          | `message`                                                |
|-------------|-------------------------------------|----------------------------------------------------------|
| 403         | Không phải chủ sở hữu conversation | `"You do not have permission to delete this document."`  |
| 404         | Document không tồn tại              | `"Document not found with id: {id}"`                     |
| 401         | Không có token                      | Unauthorized error                                       |

### Logic nghiệp vụ

1. Tìm Document theo `documentId` → 404 nếu không có
2. Kiểm tra `document.conversation.user.id == currentUser.id` → 403 nếu không phải chủ
3. **Xóa file vật lý** trên disk
4. **Xóa record trong DB** → cascade xóa toàn bộ DocumentChunks của document đó
5. Trả về success

### Business Rules

- Xóa Document → xóa toàn bộ **DocumentChunks** liên quan (cascade)
- File vật lý trên disk cũng bị xóa
- Sau khi xóa, AI sẽ **không còn truy cập** đến nội dung của tài liệu đó

---

## 4. DocumentStatus — Vòng đời trạng thái

```
Upload file
    ↓
UPLOADED  ←── Trả về ngay sau upload
    ↓
PROCESSING  ←── Đang xử lý (async)
    ↓
READY  ←── Sẵn sàng để chat
(hoặc)
FAILED  ←── Xử lý thất bại
```

### Hiển thị status trên UI

| Status       | Badge màu sắc gợi ý | Icon    | Mô tả hiển thị          |
|--------------|---------------------|---------|--------------------------|
| `UPLOADED`   | Xám                 | Clock   | "Đang chờ xử lý"         |
| `PROCESSING` | Vàng                | Spinner | "Đang xử lý..."          |
| `READY`      | Xanh lá             | Check   | "Sẵn sàng"               |
| `FAILED`     | Đỏ                  | X       | "Xử lý thất bại"         |

---

## 5. Business Rules tổng hợp

| Rule                         | Chi tiết                                               |
|------------------------------|--------------------------------------------------------|
| Giới hạn file                | Tối đa **10 files** mỗi conversation                  |
| Giới hạn kích thước          | Tối đa **10 MB** mỗi file                             |
| Định dạng cho phép           | Chỉ PDF, DOCX, TXT                                    |
| Ownership                    | Chỉ chủ conversation mới được upload/xóa/xem tài liệu |
| Xử lý bất đồng bộ            | Upload trả về ngay, xử lý diễn ra ở background        |
| Xóa cascade                  | Xóa document → xóa chunks → AI không còn context đó  |
| `storagePath` ẩn hoàn toàn  | Frontend không bao giờ thấy đường dẫn file trên server |

---

## 6. Gợi ý UI

- Hiển thị **danh sách tài liệu** trong panel bên trong conversation
- Mỗi tài liệu hiển thị: tên file, kích thước (format human-readable), status badge, nút xóa
- Khi status = `PROCESSING`: hiển thị **spinner animation**
- Khi status = `FAILED`: hiển thị nút "Xóa" và thông báo lỗi
- **Drag & drop** upload là tính năng nâng cao (Phase 8)
- Hiển thị **progress bar** khi đang upload file lớn
- Disable nút upload khi conversation đã có đủ 10 files
