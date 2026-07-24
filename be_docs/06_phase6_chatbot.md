# Phase 6 — Chatbot (RAG Chat)

> Mọi API trong phase này đều yêu cầu **Authentication** (Bearer Token).  
> AI trả lời **CHỈ dựa trên tài liệu** đã upload vào conversation.

---

## 1. Gửi câu hỏi (Chat)

### API

```
POST /api/v1/conversations/{conversationId}/chat
Authorization: Bearer <accessToken>
Content-Type: application/json
```

### Path Parameter

| Parameter        | Kiểu   | Mô tả              |
|------------------|--------|--------------------|
| `conversationId` | Long   | ID conversation    |

### Request Body

```json
{
  "question": "Spring Bean là gì?",
  "documentIds": [10, 11]
}
```

| Field         | Kiểu         | Bắt buộc | Mô tả                                                          |
|---------------|--------------|----------|----------------------------------------------------------------|
| `question`    | String       | Có       | Câu hỏi của người dùng                                        |
| `documentIds` | List\<Long\> | Không    | Lọc tìm kiếm chỉ trong các document được chỉ định. Nếu không gửi hoặc gửi `[]` → tìm trong **toàn bộ** tài liệu của conversation |

### Validation Rules

| Field      | Ràng buộc | Lỗi nếu vi phạm              |
|------------|-----------|------------------------------|
| `question` | NotBlank  | `"Question cannot be blank"` |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Chat message processed successfully",
  "data": {
    "answer": "Spring Bean là một đối tượng Java được khởi tạo và quản lý bởi Spring IoC Container. Beans được định nghĩa thông qua configuration và Spring sẽ tự động inject các dependency cần thiết.",
    "citations": [
      {
        "documentId": 10,
        "documentTitle": "SpringBoot_Guide.pdf",
        "pageNumber": 5,
        "chunkIndex": 12,
        "content": "Spring Bean là một đối tượng được quản lý bởi Spring IoC Container. Khi Spring khởi động, nó sẽ..."
      },
      {
        "documentId": 10,
        "documentTitle": "SpringBoot_Guide.pdf",
        "pageNumber": 7,
        "chunkIndex": 18,
        "content": "Các Bean có thể được khai báo bằng annotation @Component, @Service, @Repository, @Controller..."
      }
    ]
  }
}
```

### Cấu trúc ChatResponse

| Field       | Kiểu                      | Mô tả                                    |
|-------------|---------------------------|------------------------------------------|
| `answer`    | String                    | Câu trả lời từ AI                        |
| `citations` | List\<CitationResponse\>  | Danh sách các đoạn văn bản nguồn (có thể rỗng) |

### Cấu trúc CitationResponse

| Field           | Kiểu    | Mô tả                               |
|-----------------|---------|-------------------------------------|
| `documentId`    | Long    | ID tài liệu nguồn                   |
| `documentTitle` | String  | Tên tài liệu                        |
| `pageNumber`    | Integer | Số trang (có thể null)              |
| `chunkIndex`    | Integer | Số thứ tự chunk trong tài liệu      |
| `content`       | String  | Nội dung đoạn văn bản gốc được dùng |

---

## 2. RAG Pipeline khi Chat

```
[Câu hỏi của người dùng]
          ↓
[1. Lưu User Message vào DB]
          ↓
[2. Kiểm tra conversation có tài liệu không]
     ↓ Không có tài liệu             ↓ Có tài liệu
[Trả về: "Conversation này       [3. Embed câu hỏi thành vector]
 chưa có tài liệu."]                      ↓
          ↓               [4. Similarity Search (Top 5 chunks, threshold 0.6)]
[Lưu AI Message]               ↓ Không tìm thấy       ↓ Tìm thấy chunks
                          [Trả về: "Không tìm        [5. Build prompt với context]
                           thấy thông tin..."]               ↓
                                  ↓              [6. Gọi Ollama LLM (qwen3:8b)]
                          [Lưu AI Message]               ↓
                                               [7. Lưu AI Message vào DB]
                                                         ↓
                                               [8. Trả về answer + citations]
```

---

## 3. Chi tiết logic nghiệp vụ

### Bước 1: Kiểm tra ownership

- Tìm Conversation → 404 nếu không có
- Kiểm tra `conversation.userId == currentUser.id` → 403 nếu sai

### Bước 2: Lưu câu hỏi

- Lưu message với `role = USER` vào DB
- Trim khoảng trắng đầu/cuối của câu hỏi trước khi lưu

### Bước 3: Kiểm tra tài liệu

- Đếm số document trong conversation
- Nếu `docCount == 0` → trả về câu trả lời mặc định:
  ```
  "Conversation này chưa có tài liệu."
  ```

### Bước 4: Embed câu hỏi

- Gọi Ollama `nomic-embed-text` để tạo vector 768 chiều cho câu hỏi

### Bước 5: Similarity Search

| Tham số              | Giá trị mặc định | Mô tả                                              |
|----------------------|------------------|-----------------------------------------------------|
| `similarity_threshold` | **0.6**        | Chỉ lấy chunks có độ tương đồng >= 60%             |
| `top_k`              | **5**            | Lấy tối đa 5 chunks gần nhất                       |
| `documentIds` filter | Tuỳ chọn         | Lọc theo danh sách document ID nếu được cung cấp  |
| Scope                | Conversation     | Chỉ tìm trong chunks của conversation hiện tại     |

- Nếu không có chunk nào vượt ngưỡng → trả về:
  ```
  "Tôi không tìm thấy thông tin liên quan trong các tài liệu đã cung cấp."
  ```

### Bước 6: Build Prompt

System prompt gửi tới LLM (trích dẫn từ code thực tế):

```
Bạn là một trợ lý AI thân thiện. Hãy trả lời câu hỏi của người dùng CHỈ dựa vào 
ngữ cảnh tài liệu được cung cấp dưới đây.
Nếu thông tin không có trong tài liệu ngữ cảnh, hãy trả lời rằng bạn không tìm thấy 
thông tin đó trong các tài liệu đã cung cấp, không tự bịa ra câu trả lời.

Tài liệu ngữ cảnh:
---------------------
Document: SpringBoot_Guide.pdf
Content: Spring Bean là một đối tượng...

---

Document: SpringBoot_Guide.pdf
Content: Các Bean có thể được khai báo...
---------------------
```

### Bước 7: Gọi LLM

- Model: **Ollama qwen3:8b** (chạy local)
- Nếu model trả về rỗng → fallback message: `"Tôi không nhận được phản hồi từ mô hình LLM."`

### Bước 8: Lưu và trả về

- Lưu câu trả lời AI với `role = ASSISTANT`
- Trả về `answer` + `citations` (danh sách chunks đã dùng làm context)

---

## 4. Các trường hợp đặc biệt và response tương ứng

| Trường hợp                              | `answer` trả về                                                        | `citations` |
|-----------------------------------------|------------------------------------------------------------------------|-------------|
| Conversation không có tài liệu          | `"Conversation này chưa có tài liệu."`                                 | `[]`        |
| Không tìm thấy chunk liên quan          | `"Tôi không tìm thấy thông tin liên quan trong các tài liệu đã cung cấp."` | `[]`   |
| LLM không phản hồi                      | `"Tôi không nhận được phản hồi từ mô hình LLM."`                      | `[]`        |
| Tìm thấy chunks và có câu trả lời       | Câu trả lời thực sự từ AI                                              | Danh sách chunks |

> **Lưu ý:** Mọi trường hợp đều được lưu vào message history — kể cả các trường hợp không có tài liệu.

---

## 5. Các lỗi có thể xảy ra (HTTP Error)

| HTTP Status | Trường hợp                          | `message`                                                    |
|-------------|-------------------------------------|--------------------------------------------------------------|
| 400         | `question` trống                    | `"Question cannot be blank"`                                 |
| 403         | Không phải chủ sở hữu conversation | `"You do not have permission to access this conversation."`  |
| 404         | Conversation không tồn tại          | `"Conversation not found with id: {id}"`                     |
| 401         | Không có token                      | Unauthorized error                                           |
| 500         | Lỗi khi gọi Ollama hoặc lỗi server | `"An unexpected error occurred: ..."`                        |

---

## 6. Lấy lịch sử chat

### API

```
GET /api/v1/conversations/{conversationId}/messages
Authorization: Bearer <accessToken>
```

### Path Parameter

| Parameter        | Kiểu   | Mô tả           |
|------------------|--------|-----------------|
| `conversationId` | Long   | ID conversation |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Chat history retrieved successfully",
  "data": [
    {
      "id": 101,
      "role": "USER",
      "content": "Spring Bean là gì?",
      "createdAt": "2026-07-20T14:00:00+07:00"
    },
    {
      "id": 102,
      "role": "ASSISTANT",
      "content": "Spring Bean là một đối tượng Java được quản lý bởi Spring IoC Container...",
      "createdAt": "2026-07-20T14:00:05+07:00"
    },
    {
      "id": 103,
      "role": "USER",
      "content": "Dependency Injection là gì?",
      "createdAt": "2026-07-20T14:01:00+07:00"
    },
    {
      "id": 104,
      "role": "ASSISTANT",
      "content": "Dependency Injection (DI) là một design pattern...",
      "createdAt": "2026-07-20T14:01:08+07:00"
    }
  ]
}
```

### Cấu trúc MessageResponse

| Field       | Kiểu           | Mô tả                                            |
|-------------|----------------|--------------------------------------------------|
| `id`        | Long           | ID tin nhắn                                      |
| `role`      | MessageRole    | `USER` hoặc `ASSISTANT`                          |
| `content`   | String         | Nội dung tin nhắn (có thể chứa Markdown)         |
| `createdAt` | OffsetDateTime | Thời điểm tạo (ISO 8601 + timezone)              |

### Logic nghiệp vụ

1. Kiểm tra ownership của conversation
2. Lấy tất cả messages thuộc conversation
3. Sắp xếp **theo thời gian tăng dần** (cũ nhất trước — để render chat đúng thứ tự)

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                          | `message`                                                    |
|-------------|-------------------------------------|--------------------------------------------------------------|
| 403         | Không phải chủ sở hữu              | `"You do not have permission to access this conversation."`  |
| 404         | Conversation không tồn tại          | `"Conversation not found with id: {id}"`                     |
| 401         | Không có token                      | Unauthorized error                                           |

---

## 7. Business Rules tổng hợp

| Rule                              | Chi tiết                                                               |
|-----------------------------------|------------------------------------------------------------------------|
| AI chỉ dùng tài liệu của conversation | Không cross-conversation, không dùng kiến thức ngoài tài liệu      |
| Context window top-5              | Chỉ dùng 5 chunks tương đồng nhất làm context                        |
| Similarity threshold = 0.6        | Chunks dưới 60% độ tương đồng bị loại                                |
| Mọi message đều được lưu         | Kể cả khi AI trả lời "không có tài liệu"                              |
| AI trả lời bằng tiếng Việt       | System prompt được viết bằng tiếng Việt                               |
| documentIds filter (optional)     | Frontend có thể lọc context theo document cụ thể                      |
| Message history sắp xếp cũ → mới | API trả về cũ nhất trước để render đúng luồng hội thoại               |
| Câu hỏi được trim trước khi lưu  | Khoảng trắng đầu/cuối bị xóa                                          |

---

## 8. Gợi ý UI cho Chat

### Hiển thị tin nhắn

```
┌─────────────────────────────────────┐
│  [USER]   Spring Bean là gì?        │  ← justify right, bubble màu xanh
│  14:00                               │
├─────────────────────────────────────┤
│  [AI]     Spring Bean là một đối    │  ← justify left, bubble màu xám
│           tượng Java...              │
│                                      │
│  📄 Nguồn: SpringBoot_Guide.pdf     │  ← citations (collapsible)
│     Trang 5 · Đoạn 12               │
│  14:00:05                            │
└─────────────────────────────────────┘
```

### Citations

- Hiển thị collapsible "Xem nguồn tham khảo" dưới câu trả lời AI
- Mỗi citation hiển thị: tên tài liệu, số trang, preview nội dung đoạn văn
- Nếu `citations = []` → không hiển thị phần nguồn

### Markdown Rendering

- AI có thể trả về nội dung dạng Markdown (headers, bold, code block, list...)
- Frontend cần render Markdown thay vì hiển thị raw text
- Gợi ý library: `react-markdown` với `remark-gfm`

### UX khuyến nghị

- Khi user gửi câu hỏi: hiển thị **loading animation** (typing indicator)
- Auto scroll to bottom khi có message mới
- Disable input khi đang chờ response
- Hiển thị thông báo rõ ràng khi AI trả lời "không có tài liệu"
- Khi có `documentIds` filter: hiển thị badge "Đang tìm trong: [tên file]..."

### documentIds Filter (Optional Feature)

Frontend có thể cho phép user chọn "Chỉ tìm trong tài liệu này":

```json
{
  "question": "Dependency Injection là gì?",
  "documentIds": [10]
}
```

Nếu không chọn → gửi `"documentIds": []` hoặc bỏ field → tìm trong toàn bộ tài liệu.
