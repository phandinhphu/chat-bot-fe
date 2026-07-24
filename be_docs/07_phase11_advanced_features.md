# Tài liệu Tích hợp Frontend - Phase 11: Tính năng nâng cao RAG

Tài liệu này hướng dẫn đội ngũ Frontend cập nhật giao diện và tích hợp các API mới từ **Phase 11 (Tính năng nâng cao)**.

---

## 1. Cập nhật Upload Tài liệu (OCR & Hỗ trợ Ảnh)

Đường dẫn lưu trữ và tải lên tài liệu (`POST /api/v1/conversations/{conversationId}/documents`) đã được mở rộng hỗ trợ định dạng hình ảnh làm đầu vào dữ liệu.

- **Các định dạng file được hỗ trợ mới**: `image/png`, `image/jpeg`, `image/jpg` (bên cạnh `application/pdf`, `.docx`, `.txt` cũ).
- **Cách hoạt động**:
  - Khi tải ảnh lên, hệ thống sẽ tự động sử dụng mô hình Vision của Ollama (ví dụ: `llava`) để chạy OCR trích xuất văn bản.
  - Nếu mô hình Vision không khả dụng, hệ thống sẽ tự động chuyển sang cơ chế OCR cục bộ (Tesseract) để trích xuất văn bản.
  - Khi tải PDF thông thường, hệ thống tự động nhận dạng xem trang đó có bảng biểu hay không để xuất thành Markdown Table (giúp AI đọc hiểu dữ liệu dạng cột dễ dàng).
  - Nếu PDF được scan dưới dạng hình ảnh (scanned PDF), hệ thống tự động render từng trang thành ảnh và chạy OCR trích xuất văn bản.

---

## 2. API Danh sách Mô hình (Multi-Model Support)

Dùng để lấy danh sách các mô hình LLM đang có sẵn trên máy chủ Ollama, giúp người dùng chọn mô hình tương ứng cho cuộc hội thoại.

- **API**: `GET /api/v1/models`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Phản hồi mẫu (Success 200 OK)**:
```json
{
  "success": true,
  "message": "Models retrieved successfully",
  "data": [
    "qwen3:8b",
    "llama3:latest",
    "llava:latest"
  ]
}
```

---

## 3. Cập nhật API Conversation (Chọn Mô hình)

Khi tạo mới hoặc đổi tên cuộc trò chuyện, người dùng có thể tùy chọn thiết lập mô hình LLM cụ thể. Nếu không truyền, hệ thống sẽ dùng mô hình mặc định (`qwen3:8b`).

### 3.1. Tạo cuộc hội thoại mới
- **API**: `POST /api/v1/conversations`
- **Payload**:
```json
{
  "title": "Hỏi đáp dự án tài chính",
  "modelName": "llama3:latest" 
}
```
- **Phản hồi mẫu**:
```json
{
  "success": true,
  "message": "Conversation created successfully",
  "data": {
    "id": 12,
    "title": "Hỏi đáp dự án tài chính",
    "modelName": "llama3:latest",
    "createdAt": "2026-07-22T11:50:00+07:00"
  }
}
```

### 3.2. Cập nhật cuộc hội thoại
- **API**: `PUT /api/v1/conversations/{id}`
- **Payload**:
```json
{
  "title": "Hỏi đáp dự án tài chính (Đã đổi tên)",
  "modelName": "qwen3:8b"
}
```

---

## 4. API Tóm tắt Tài liệu (Document Summary)

Tóm tắt tài liệu tự động được sinh ra ngay sau khi upload tài liệu thành công (khi trạng thái tài liệu chuyển sang `READY`). 
Frontend có thể lấy tóm tắt để hiển thị ở danh sách file tài liệu hoặc phần thông tin chi tiết tài liệu.

- **API**: `GET /api/v1/documents/{documentId}/summary`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Phản hồi mẫu**:
```json
{
  "success": true,
  "message": "Document summary retrieved successfully",
  "data": {
    "id": 42,
    "conversationId": 12,
    "title": "Báo cáo tài chính Q2.pdf",
    "fileName": "Báo cáo tài chính Q2.pdf",
    "fileSize": 1048576,
    "contentType": "application/pdf",
    "status": "READY",
    "summary": "Tài liệu này là báo cáo tài chính Quý 2 năm 2026 của công ty. Nội dung tập trung báo cáo doanh thu tăng trưởng 15% so với cùng kỳ năm ngoái nhờ vào doanh số thương mại điện tử. Chi phí vận hành tăng nhẹ và lợi nhuận gộp đạt mức ổn định.",
    "uploadedAt": "2026-07-22T11:45:00+07:00"
  }
}
```

---

## 5. API Đề xuất Câu hỏi (Suggested Questions)

Sau khi người dùng upload tài liệu vào conversation, hệ thống có thể phân tích nội dung tài liệu để gợi ý 3-5 câu hỏi tiêu biểu liên quan. Frontend có thể hiển thị các câu hỏi này dưới dạng các thẻ gợi ý (suggested tags) để người dùng click hỏi nhanh.

- **API**: `GET /api/v1/conversations/{conversationId}/suggested-questions`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`
- **Phản hồi mẫu**:
```json
{
  "success": true,
  "message": "Suggested questions generated successfully",
  "data": [
    "Doanh thu thương mại điện tử trong quý này đạt bao nhiêu?",
    "Các nguyên nhân chính dẫn đến tăng chi phí vận hành?",
    "Tỉ lệ tăng trưởng lợi nhuận gộp so với quý trước là bao nhiêu?"
  ]
}
```

---

## 6. Cơ chế Tìm kiếm Kết hợp & Tái Xếp Hạng (Dưới Backend)

Đội ngũ Frontend không cần xử lý phần này, tuy nhiên đây là thông tin cần biết về chất lượng câu trả lời RAG:
1. **Hybrid Search (Tìm kiếm kết hợp)**: Khi người dùng chat, backend sẽ đồng thời chạy Vector Search (tìm theo ý nghĩa ngữ nghĩa) và Keyword Search (tìm kiếm từ khóa chính xác), sau đó hợp nhất kết quả sử dụng giải thuật Reciprocal Rank Fusion (RRF).
2. **Re-ranking (Tái xếp hạng)**: Chạy giải thuật so khớp cosine chi tiết trên các chunk tìm được để chọn ra 5 đoạn ngữ cảnh sát nhất với câu hỏi thực tế của người dùng trước khi gửi cho LLM. Điều này giúp giảm thiểu việc sinh câu trả lời bịa đặt (hallucination).
