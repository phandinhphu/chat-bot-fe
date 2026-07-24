# AI RAG Chatbot — Tài liệu tổng quan dành cho Frontend (Phase 7)

> **Phiên bản backend:** v1.0  
> **Base URL:** `http://localhost:8080`  
> **Ngày cập nhật:** 2026-07-20

---

## 1. Mục tiêu hệ thống

Hệ thống cho phép người dùng:

- Đăng ký / Đăng nhập bằng email & password
- Tạo nhiều **cuộc trò chuyện (Conversation)** riêng biệt
- Upload tài liệu (PDF, DOCX, TXT) vào từng cuộc trò chuyện
- Chat với AI — AI **chỉ trả lời dựa trên tài liệu** của cuộc trò chuyện đó
- Xem lại lịch sử chat

---

## 2. Cấu trúc API

Tất cả API đều có prefix:

```
/api/v1/
```

### Nhóm API

| Module         | Endpoint prefix                          | Auth required |
|----------------|------------------------------------------|---------------|
| Authentication | `/api/v1/auth`                           | Không         |
| Conversation   | `/api/v1/conversations`                  | Có            |
| Document       | `/api/v1/conversations/{id}/documents`   | Có            |
| Chat           | `/api/v1/conversations/{id}/chat`        | Có            |
| Messages       | `/api/v1/conversations/{id}/messages`    | Có            |

---

## 3. Xác thực (Authentication)

Backend sử dụng **JWT Bearer Token**.

Frontend phải:
1. Gọi `/api/v1/auth/login` → nhận `accessToken` + `refreshToken`
2. Gửi `accessToken` trong **mọi request** cần xác thực:

```
Authorization: Bearer <accessToken>
```

3. Khi `accessToken` hết hạn → gọi `/api/v1/auth/refresh` để lấy token mới

---

## 4. Cấu trúc Response chuẩn

Mọi API đều trả về cùng một format:

```json
{
  "success": true,
  "message": "Mô tả kết quả",
  "data": { ... }
}
```

Khi lỗi:

```json
{
  "success": false,
  "message": "Mô tả lỗi",
  "data": null
}
```

---

## 5. HTTP Status Codes

| Status | Ý nghĩa                                             |
|--------|-----------------------------------------------------|
| 200    | Thành công                                          |
| 201    | Tạo mới thành công                                  |
| 400    | Bad Request — dữ liệu không hợp lệ                  |
| 401    | Unauthorized — chưa đăng nhập hoặc token hết hạn    |
| 403    | Forbidden — không có quyền truy cập                 |
| 404    | Not Found — resource không tồn tại                  |
| 500    | Internal Server Error — lỗi server                  |

---

## 6. Danh sách tài liệu chi tiết

| File                         | Nội dung                                  |
|------------------------------|-------------------------------------------|
| `01_phase1_foundation.md`    | Phase 1 — Foundation (Database/Entities)  |
| `02_phase2_authentication.md`| Phase 2 — Đăng ký, Đăng nhập, JWT        |
| `03_phase3_conversation.md`  | Phase 3 — CRUD Cuộc trò chuyện           |
| `04_phase4_document.md`      | Phase 4 — Upload và Quản lý tài liệu     |
| `05_phase5_processing.md`    | Phase 5 — Xử lý tài liệu (RAG Pipeline)  |
| `06_phase6_chatbot.md`       | Phase 6 — Chat với AI                    |

---

## 7. Flow hoàn chỉnh của người dùng

```
[Đăng ký / Đăng nhập]
        ↓
[Nhận accessToken + refreshToken]
        ↓
[Tạo Conversation mới]
        ↓
[Upload tài liệu vào Conversation]
        ↓
[Hệ thống xử lý tài liệu bất đồng bộ]
        ↓
[Chat — AI trả lời dựa trên tài liệu]
        ↓
[Lịch sử chat được lưu tự động]
```
