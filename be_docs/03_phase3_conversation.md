# Phase 3 — Conversation (Quản lý cuộc trò chuyện)

> Mọi API trong phase này đều yêu cầu **Authentication** (Bearer Token).  
> Người dùng chỉ thấy và quản lý được **cuộc trò chuyện của chính mình**.

---

## 1. Lấy danh sách cuộc trò chuyện

### API

```
GET /api/v1/conversations
Authorization: Bearer <accessToken>
```

### Input

Không có request body. Hệ thống tự lấy user từ token.

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Conversations retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "Tài liệu Java Spring Boot",
      "createdAt": "2026-07-20T10:00:00+07:00"
    },
    {
      "id": 2,
      "title": "Hỏi về Machine Learning",
      "createdAt": "2026-07-19T15:30:00+07:00"
    }
  ]
}
```

### Cấu trúc ConversationResponse

| Field       | Kiểu dữ liệu    | Mô tả                                |
|-------------|-----------------|--------------------------------------|
| `id`        | Long            | ID cuộc trò chuyện                   |
| `title`     | String          | Tên cuộc trò chuyện                  |
| `createdAt` | OffsetDateTime  | Thời điểm tạo (ISO 8601 + timezone)  |

### Logic nghiệp vụ

1. Lấy user từ JWT token
2. Truy vấn tất cả Conversation thuộc user đó
3. Sắp xếp **mới nhất trước** (ORDER BY `created_at` DESC)
4. Trả về danh sách

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp        | `message`          |
|-------------|-------------------|--------------------|
| 401         | Không có token    | Unauthorized error |

---

## 2. Tạo cuộc trò chuyện mới

### API

```
POST /api/v1/conversations
Authorization: Bearer <accessToken>
Content-Type: application/json
```

### Request Body

```json
{
  "title": "Tài liệu Spring Boot 2026"
}
```

### Validation Rules

| Field   | Ràng buộc                    | Lỗi nếu vi phạm                              |
|---------|------------------------------|----------------------------------------------|
| `title` | NotBlank, tối đa 100 ký tự   | "Title must not be blank" / "Title must not exceed 100 characters" |

### Response thành công (201 Created)

```json
{
  "success": true,
  "message": "Conversation created successfully",
  "data": {
    "id": 3,
    "title": "Tài liệu Spring Boot 2026",
    "createdAt": "2026-07-20T13:30:00+07:00"
  }
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                               | `message`                                                           |
|-------------|------------------------------------------|---------------------------------------------------------------------|
| 400         | Title trống hoặc quá 100 ký tự           | Validation message                                                  |
| 400         | Đã đạt giới hạn 10 conversations         | `"You have reached the maximum of 10 conversations. Please delete an existing conversation before creating a new one."` |
| 401         | Không có token                           | Unauthorized error                                                  |

### Logic nghiệp vụ

1. Lấy user từ JWT token
2. **Đếm số conversation hiện có** của user
3. Nếu `count >= 10` → throw `BadRequestException` (HTTP 400)
4. Trim khoảng trắng đầu/cuối của `title`
5. Lưu Conversation mới vào DB
6. Trả về ConversationResponse

### Business Rules

- **Giới hạn tối đa 10 conversations mỗi user** — Frontend cần ẩn/disable nút "New Chat" khi đã đạt giới hạn, hoặc hiển thị thông báo yêu cầu xóa conversation cũ
- `title` sẽ được **trim** (xóa khoảng trắng đầu/cuối) trước khi lưu

---

## 3. Đổi tên cuộc trò chuyện

### API

```
PUT /api/v1/conversations/{id}
Authorization: Bearer <accessToken>
Content-Type: application/json
```

### Path Parameter

| Parameter | Kiểu   | Mô tả                      |
|-----------|--------|----------------------------|
| `id`      | Long   | ID cuộc trò chuyện cần sửa |

### Request Body

```json
{
  "title": "Tên mới cho cuộc trò chuyện"
}
```

### Validation Rules

| Field   | Ràng buộc                    | Lỗi nếu vi phạm            |
|---------|------------------------------|-----------------------------|
| `title` | NotBlank, tối đa 100 ký tự   | Validation message          |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Conversation updated successfully",
  "data": {
    "id": 3,
    "title": "Tên mới cho cuộc trò chuyện",
    "createdAt": "2026-07-20T13:30:00+07:00"
  }
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                                | `message`                                                    |
|-------------|-------------------------------------------|--------------------------------------------------------------|
| 400         | Validation thất bại                       | Validation message                                           |
| 403         | User không phải chủ sở hữu               | `"You do not have permission to access this conversation."`  |
| 404         | Conversation không tồn tại               | `"Conversation not found with id: {id}"`                     |
| 401         | Không có token                           | Unauthorized error                                           |

### Logic nghiệp vụ

1. Tìm Conversation theo `id` → 404 nếu không tồn tại
2. Kiểm tra `conversation.userId == currentUser.id` → 403 nếu không khớp
3. Trim và gán title mới
4. Lưu vào DB (trong transaction)
5. Trả về ConversationResponse đã cập nhật

---

## 4. Xóa cuộc trò chuyện

### API

```
DELETE /api/v1/conversations/{id}
Authorization: Bearer <accessToken>
```

### Path Parameter

| Parameter | Kiểu   | Mô tả                      |
|-----------|--------|----------------------------|
| `id`      | Long   | ID cuộc trò chuyện cần xóa |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Conversation deleted successfully",
  "data": null
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                                | `message`                                                    |
|-------------|-------------------------------------------|--------------------------------------------------------------|
| 403         | User không phải chủ sở hữu               | `"You do not have permission to access this conversation."`  |
| 404         | Conversation không tồn tại               | `"Conversation not found with id: {id}"`                     |
| 401         | Không có token                           | Unauthorized error                                           |

### Logic nghiệp vụ

1. Tìm Conversation theo `id` → 404 nếu không tồn tại
2. Kiểm tra ownership → 403 nếu không phải chủ
3. Xóa Conversation khỏi DB
4. **CASCADE tự động xóa:** Documents → DocumentChunks → Messages (do ràng buộc FK CASCADE trên DB)

### Business Rules — Cascade Delete

Khi xóa 1 Conversation, **toàn bộ dữ liệu liên quan bị xóa vĩnh viễn:**

```
Conversation (bị xóa)
  ├── Documents (bị xóa)
  │    └── DocumentChunks (bị xóa)
  └── Messages (bị xóa)
```

> Frontend cần hiển thị **confirmation dialog** trước khi cho phép xóa, vì thao tác này **không thể hoàn tác**.

---

## 5. Business Rules tổng hợp

| Rule                          | Chi tiết                                                            |
|-------------------------------|---------------------------------------------------------------------|
| Giới hạn conversations        | Mỗi user tối đa **10 conversations**                               |
| Ownership enforcement         | User chỉ xem/sửa/xóa được conversation **của chính mình**         |
| Title tự động trim            | Khoảng trắng đầu/cuối của title bị xóa trước khi lưu              |
| Xóa cascade                   | Xóa conversation → xóa toàn bộ documents, chunks, messages         |
| Thứ tự hiển thị               | Danh sách luôn sắp xếp **mới nhất lên đầu** (newest first)         |

---

## 6. Gợi ý UI

- **Sidebar** hiển thị danh sách Conversation, mới nhất trên cùng
- Nút **"New Chat"**: disabled hoặc hiển thị cảnh báo khi user đã có 10 conversations
- Double-click hoặc nút edit để **đổi tên** conversation
- Nút xóa có **confirmation modal**: "Bạn có chắc muốn xóa? Tất cả tài liệu và lịch sử chat sẽ bị mất."
- Khi xóa thành công → tự động chuyển sang conversation khác hoặc trang trống
