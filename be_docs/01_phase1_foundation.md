# Phase 1 — Foundation

> Tầng nền tảng: kết nối database, thiết kế schema, entities.  
> Không có REST API trực tiếp cho phase này.  
> Tài liệu này mô tả **cấu trúc dữ liệu** mà Frontend cần biết để hiểu các field trong response.

---

## 1. Database Schema

### Bảng `users`

| Column       | Kiểu dữ liệu    | Ràng buộc                  | Mô tả                          |
|--------------|-----------------|----------------------------|--------------------------------|
| `id`         | BIGINT          | PK, auto-increment         | ID người dùng                  |
| `username`   | VARCHAR(50)     | NOT NULL, UNIQUE           | Tên hiển thị                   |
| `email`      | VARCHAR(100)    | NOT NULL, UNIQUE           | Email đăng nhập                |
| `password`   | TEXT            | NOT NULL                   | Mật khẩu đã được mã hoá BCrypt |
| `role`       | VARCHAR         | NOT NULL, DEFAULT USER     | Vai trò: `ROLE_USER`           |
| `created_at` | TIMESTAMPTZ     | NOT NULL, auto             | Thời điểm tạo tài khoản        |
| `updated_at` | TIMESTAMPTZ     | NOT NULL, auto             | Thời điểm cập nhật cuối        |

---

### Bảng `conversations`

| Column       | Kiểu dữ liệu | Ràng buộc                     | Mô tả                           |
|--------------|--------------|-------------------------------|---------------------------------|
| `id`         | BIGINT       | PK, auto-increment            | ID cuộc trò chuyện              |
| `user_id`    | BIGINT       | FK → users.id, NOT NULL       | Người sở hữu                    |
| `title`      | VARCHAR(100) | NOT NULL                      | Tên cuộc trò chuyện             |
| `created_at` | TIMESTAMPTZ  | NOT NULL, auto                | Thời điểm tạo                   |
| `updated_at` | TIMESTAMPTZ  | NOT NULL, auto                | Thời điểm cập nhật cuối         |

**Quan hệ:** `User` 1 → N `Conversation`

---

### Bảng `documents`

| Column         | Kiểu dữ liệu | Ràng buộc                         | Mô tả                                         |
|----------------|--------------|-----------------------------------|-----------------------------------------------|
| `id`           | BIGINT       | PK, auto-increment                | ID tài liệu                                   |
| `conversation_id` | BIGINT    | FK → conversations.id, NOT NULL   | Thuộc cuộc trò chuyện nào                     |
| `title`        | TEXT         | NOT NULL                          | Tên tài liệu (= tên file gốc)                 |
| `file_name`    | TEXT         | NOT NULL                          | Tên file gốc khi upload                       |
| `file_size`    | BIGINT       | NOT NULL                          | Kích thước file (bytes)                       |
| `content_type` | VARCHAR      | NOT NULL                          | MIME type (vd: `application/pdf`)             |
| `storage_path` | TEXT         | NOT NULL                          | Đường dẫn file lưu trữ trên server           |
| `status`       | VARCHAR      | NOT NULL, DEFAULT `UPLOADED`      | Trạng thái xử lý (xem bên dưới)              |
| `uploaded_at`  | TIMESTAMPTZ  | NOT NULL, auto                    | Thời điểm upload                              |
| `created_at`   | TIMESTAMPTZ  | NOT NULL, auto                    | Thời điểm tạo record                         |
| `updated_at`   | TIMESTAMPTZ  | NOT NULL, auto                    | Thời điểm cập nhật cuối                      |

**Quan hệ:** `Conversation` 1 → N `Document`

**DocumentStatus enum:**

| Giá trị      | Ý nghĩa                                                   |
|--------------|-----------------------------------------------------------|
| `UPLOADED`   | File đã lưu lên disk, chưa bắt đầu xử lý                |
| `PROCESSING` | Đang trích xuất text, chunking, embedding                |
| `READY`      | Xử lý xong — sẵn sàng để chat                           |
| `FAILED`     | Có lỗi trong quá trình xử lý (xem server log)           |

---

### Bảng `document_chunks`

| Column          | Kiểu dữ liệu    | Ràng buộc                       | Mô tả                              |
|-----------------|-----------------|---------------------------------|------------------------------------|
| `id`            | BIGINT          | PK, auto-increment              | ID chunk                           |
| `conversation_id` | BIGINT        | FK → conversations.id, NOT NULL | Thuộc conversation nào             |
| `document_id`   | BIGINT          | FK → documents.id, NOT NULL     | Thuộc document nào                 |
| `chunk_index`   | INT             | NOT NULL                        | Số thứ tự chunk trong document     |
| `page_number`   | INT             | Nullable                        | Số trang (nếu có)                  |
| `content`       | TEXT            | NOT NULL                        | Nội dung đoạn văn bản              |
| `embedding`     | VECTOR(768)     | NOT NULL                        | Vector embedding 768 chiều         |
| `created_at`    | TIMESTAMPTZ     | NOT NULL, auto                  | Thời điểm tạo                      |

**Quan hệ:** `Document` 1 → N `DocumentChunk`

> **Frontend không cần hiển thị bảng này trực tiếp.** Dữ liệu chunk xuất hiện trong `citations` của Chat response.

---

### Bảng `messages`

| Column           | Kiểu dữ liệu | Ràng buộc                        | Mô tả                                |
|------------------|--------------|----------------------------------|--------------------------------------|
| `id`             | BIGINT       | PK, auto-increment               | ID tin nhắn                          |
| `conversation_id`| BIGINT       | FK → conversations.id, NOT NULL  | Thuộc conversation nào               |
| `role`           | VARCHAR      | NOT NULL                         | Vai trò: `USER`, `ASSISTANT`, `SYSTEM` |
| `content`        | TEXT         | NOT NULL                         | Nội dung tin nhắn                    |
| `created_at`     | TIMESTAMPTZ  | NOT NULL, auto                   | Thời điểm tạo                        |
| `updated_at`     | TIMESTAMPTZ  | NOT NULL, auto                   | Thời điểm cập nhật cuối              |

**Quan hệ:** `Conversation` 1 → N `Message`

**MessageRole enum:**

| Giá trị     | Ý nghĩa                              |
|-------------|--------------------------------------|
| `USER`      | Tin nhắn do người dùng gửi           |
| `ASSISTANT` | Tin nhắn do AI tạo ra                |
| `SYSTEM`    | System prompt (không hiển thị ra UI) |

---

### Bảng `refresh_tokens`

| Column       | Kiểu dữ liệu | Ràng buộc              | Mô tả                         |
|--------------|--------------|------------------------|-------------------------------|
| `id`         | BIGINT       | PK, auto-increment     | ID token                      |
| `user_id`    | BIGINT       | FK → users.id, NOT NULL| Chủ sở hữu token              |
| `token`      | TEXT         | NOT NULL, UNIQUE       | Giá trị refresh token (UUID)  |
| `expiry_date`| TIMESTAMPTZ  | NOT NULL               | Thời điểm hết hạn             |
| `revoked`    | BOOLEAN      | NOT NULL, DEFAULT false| Đã thu hồi hay chưa           |

> Frontend lưu refresh token trong `localStorage` / `httpOnly cookie` để tự động làm mới access token.

---

## 2. Quan hệ tổng thể

```
User
 └── Conversation (1-N)
      ├── Document (1-N)
      │    └── DocumentChunk (1-N)
      └── Message (1-N)
```

---

## 3. Business Rules (Tầng nền)

- Mỗi entity đều có `created_at` và `updated_at` được tự động gán bởi server
- Tất cả timestamp là **OffsetDateTime** (ISO 8601 với timezone), ví dụ: `2026-07-20T13:30:00+07:00`
- Frontend **không cần** gửi `created_at` / `updated_at` — server tự xử lý
- `storage_path` không bao giờ xuất hiện trong response trả về client (ẩn nội bộ)
