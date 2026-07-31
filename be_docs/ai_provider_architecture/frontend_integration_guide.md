# Hướng dẫn Tích hợp Frontend - Kiến trúc AI Provider (Phase A1 - A8)

Tài liệu này tổng hợp toàn bộ các thay đổi ở Backend từ **Phase A1 đến Phase A8** liên quan đến việc hỗ trợ đa nhà cung cấp dịch vụ AI (Multi-AI-Provider: Ollama, Gemini, OpenAI, v.v.). Đội ngũ Frontend cần thực hiện các thay đổi dưới đây để đồng bộ và tương thích với API mới của Backend.

---

## 1. Các thay đổi quan trọng (Breaking Changes)

> [!WARNING]
> Những thay đổi dưới đây sẽ làm hỏng (break) giao diện hoặc luồng tích hợp cũ nếu không được cập nhật:
>
> 1. **Xóa hoàn toàn Endpoint cũ:** `GET /api/v1/models` đã bị xóa.
> 2. **Thay đổi cấu trúc Request/Response của Conversation:**
>    - Trường `modelName` bị đổi tên thành `model`.
>    - Bổ sung trường bắt buộc `provider`.

---

## 2. API Endpoints mới và thay đổi

### 2.1. Lấy danh sách AI Providers đang hoạt động
Dùng để hiển thị danh sách các Provider hỗ trợ chat trong giao diện (ví dụ: Local Ollama, Google Gemini).

* **Method:** `GET`
* **URL:** `/api/v1/ai/providers`
* **Response:** `ApiResponse<List<ProviderInfoResponse>>`
* **Ví dụ JSON phản hồi:**
  ```json
  {
    "success": true,
    "message": "Providers retrieved successfully",
    "data": [
      {
        "id": "OLLAMA",
        "displayName": "Local Ollama",
        "enabled": true
      },
      {
        "id": "GEMINI",
        "displayName": "Google Gemini",
        "enabled": true
      }
    ]
  }
  ```

### 2.2. Lấy danh sách Models khả dụng theo Provider
Lấy danh sách các dòng model mà Provider được chọn hỗ trợ (Ollama sẽ lấy danh sách local models thực tế, Gemini lấy danh sách models được cấu hình sẵn trên server).

* **Method:** `GET`
* **URL:** `/api/v1/ai/providers/{provider}/models`
  *(Lưu ý: `{provider}` không phân biệt chữ hoa/chữ thường, ví dụ: `ollama` hoặc `GEMINI`)*
* **Response:** `ApiResponse<List<String>>`
* **Ví dụ JSON phản hồi (`/api/v1/ai/providers/OLLAMA/models`):**
  ```json
  {
    "success": true,
    "message": "Models retrieved successfully",
    "data": [
      "qwen3:8b",
      "llama3.2"
    ]
  }
  ```
* **Ví dụ JSON phản hồi (`/api/v1/ai/providers/GEMINI/models`):**
  ```json
  {
    "success": true,
    "message": "Models retrieved successfully",
    "data": [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-3.5-flash"
    ]
  }
  ```

### 2.3. Thay đổi trong API Conversation

#### A. Tạo cuộc trò chuyện mới (`POST /api/v1/conversations`)
Frontend bắt buộc phải gửi thông tin `provider` và `model` (được đổi tên từ `modelName`).

* **Payload cũ (Phase 7.1):**
  ```json
  {
    "title": "Hỏi đáp tài liệu",
    "modelName": "qwen3:8b"
  }
  ```
* **Payload mới (Phase A8):**
  ```json
  {
    "title": "Hỏi đáp tài liệu",
    "provider": "OLLAMA",  // Bắt buộc: "OLLAMA" hoặc "GEMINI"
    "model": "qwen3:8b",    // Không bắt buộc: nếu không truyền sẽ dùng model mặc định của Provider đó
    "temperature": 0.7,     // Không bắt buộc
    "maxTokens": 1000,      // Không bắt buộc
    "promptTemplate": "..." // Không bắt buộc
  }
  ```
* **Response:** `ApiResponse<ConversationResponse>`
  ```json
  {
    "success": true,
    "message": "Conversation created successfully",
    "data": {
      "id": 20,
      "title": "Hỏi đáp tài liệu",
      "provider": "OLLAMA",
      "model": "qwen3:8b",
      "temperature": 0.7,
      "maxTokens": 1000,
      "promptTemplate": null,
      "createdAt": "2026-07-31T10:30:00+07:00"
    }
  }
  ```

#### B. Cập nhật cuộc trò chuyện (`PUT /api/v1/conversations/{id}`)
Khi cập nhật thông tin cài đặt cuộc trò chuyện, Payload gửi lên cũng phải tương ứng cấu trúc mới.

* **Payload:**
  ```json
  {
    "title": "Tên mới cuộc trò chuyện",
    "provider": "GEMINI",
    "model": "gemini-2.5-flash",
    "temperature": 0.5
  }
  ```

#### C. Lấy danh sách cuộc trò chuyện (`GET /api/v1/conversations`)
Các đối tượng hội thoại trả về trong trường `data` sẽ chứa `provider` và `model` (không còn chứa `modelName`).

---

## 3. Luồng làm việc đề xuất cho Frontend (UI/UX Flow)

Để mang lại trải nghiệm mượt mà khi tích hợp hệ thống đa nhà cung cấp, Frontend nên triển khai luồng tương tác sau khi tạo Chat mới (New Chat):

```mermaid
graph TD
    A[Bắt đầu New Chat] --> B[Gọi API GET /api/v1/ai/providers]
    B --> C[Hiển thị danh sách Provider cho người dùng chọn]
    C --> D{Người dùng chọn Provider}
    D -->|Chọn OLLAMA| E[Gọi API GET /api/v1/ai/providers/OLLAMA/models]
    D -->|Chọn GEMINI| F[Gọi API GET /api/v1/ai/providers/GEMINI/models]
    E --> G[Cập nhật danh sách Model tương ứng]
    F --> G
    G --> H[Người dùng chọn Model & Nhập tiêu đề]
    H --> I[Gửi POST /api/v1/conversations với provider & model]
    I --> J[Tạo Chat thành công & Chuyển sang màn hình Chat]
```

### Chi tiết giao diện đề xuất:
1. **Provider Selector (Dropdown):** 
   - Label: `AI Provider` / `Nhà cung cấp`
   - Hiển thị tên từ thuộc tính `displayName` (ví dụ: `Google Gemini`), giá trị lưu trữ gửi lên API là `id` (ví dụ: `GEMINI`).
2. **Model Selector (Dropdown):**
   - Label: `AI Model` / `Mô hình`
   - Bị vô hiệu hóa (disabled) cho tới khi người dùng chọn xong Provider.
   - Khi Provider thay đổi, tự động gọi API lấy danh sách model và reset model đang chọn về giá trị trống hoặc model đầu tiên của danh sách mới.
3. **Sidebar / Chat Title Header:**
   - Hiển thị nhãn (tag) nhỏ biểu thị **Provider** và **Model** hiện tại của cuộc trò chuyện (ví dụ: `[Gemini] gemini-2.5-flash` hoặc `[Ollama] qwen3:8b`) để người dùng dễ nhận biết ngữ cảnh chat.

---

## 4. Xử lý lỗi (Error Handling)

Khi gọi API, nếu Frontend gửi sai thông tin `provider` hoặc `model`, Backend sẽ phản hồi với mã lỗi `400 Bad Request` dưới dạng:

```json
{
  "success": false,
  "message": "Unsupported provider: [TÊN_PROVIDER_SAI] hoặc Model [TÊN_MODEL_SAI] is not supported by provider [PROVIDER]",
  "data": null
}
```

Frontend nên bắt các thông báo này từ trường `message` để hiển thị cảnh báo trực quan cho người dùng thay vì hiển thị lỗi chung chung.
