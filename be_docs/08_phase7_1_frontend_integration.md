# Tài liệu Tích hợp Frontend - Phase 7.1: Nâng cao Backend (Settings, Stream SSE, Auto-Title)

Tài liệu này hướng dẫn đội ngũ Frontend cập nhật giao diện, tích hợp các cấu hình chat mới và xử lý phản hồi dạng Streaming (SSE) từ **Phase 7.1**.

---

## 1. Cấu hình Chat (Chat Settings)

Các cấu hình chat đã được bổ sung trực tiếp vào từng Conversation. Người dùng có thể tùy chỉnh các thuộc tính này tại giao diện cài đặt của từng phòng chat.

### 1.1. Các tham số cấu hình mới
- **`temperature`** (Double): Độ sáng tạo của câu trả lời. Phạm vi giá trị từ `0.0` đến `2.0` (mặc định của hệ thống là `0.7`).
- **`maxTokens`** (Integer): Số lượng token tối đa mà LLM có thể sinh ra trong câu trả lời (phải lớn hơn hoặc bằng `1`). Mặc định sử dụng cấu hình của hệ thống.
- **`promptTemplate`** (String): Mẫu prompt hệ thống tùy chỉnh. Phải chứa placeholder `{context}` để hệ thống tự động chèn các tài liệu liên quan vào khi chat. Nếu không có `{context}`, hệ thống sẽ tự động nối ngữ cảnh vào cuối prompt.

### 1.2. Cập nhật API Conversation (Tạo/Cập nhật/Lấy thông tin)

Các trường cấu hình này được truyền đi thông qua Payload của API Conversation.

#### Tạo cuộc hội thoại mới với cài đặt
- **API**: `POST /api/v1/conversations`
- **Payload**:
```json
{
  "title": "Hỏi đáp tài liệu hợp đồng",
  "modelName": "qwen3:8b",
  "temperature": 0.5,
  "maxTokens": 1000,
  "promptTemplate": "Bạn là trợ lý pháp lý chuyên nghiệp. Hãy dựa vào tài liệu sau để trả lời:\n\n{context}"
}
```
- **Phản hồi mẫu (Success 201 Created)**:
```json
{
  "success": true,
  "message": "Conversation created successfully",
  "data": {
    "id": 15,
    "title": "Hỏi đáp tài liệu hợp đồng",
    "modelName": "qwen3:8b",
    "temperature": 0.5,
    "maxTokens": 1000,
    "promptTemplate": "Bạn là trợ lý pháp lý chuyên nghiệp. Hãy dựa vào tài liệu sau để trả lời:\n\n{context}",
    "createdAt": "2026-07-23T10:15:00+07:00"
  }
}
```

#### Cập nhật cài đặt cuộc hội thoại
Dùng để thay đổi cài đặt phòng chat hiện tại.
- **API**: `PUT /api/v1/conversations/{id}`
- **Payload**:
```json
{
  "title": "Hỏi đáp tài liệu hợp đồng (Đã cập nhật cấu hình)",
  "modelName": "qwen3:8b",
  "temperature": 0.8,
  "maxTokens": 2000,
  "promptTemplate": "Bạn là chuyên gia RAG. Trả lời dựa trên:\n\n{context}"
}
```

#### Danh sách cuộc hội thoại
- **API**: `GET /api/v1/conversations`
- Mảng trả về trong `data` của mỗi conversation giờ đây sẽ bao gồm đầy đủ các trường `temperature`, `maxTokens`, và `promptTemplate`.

---

## 2. Phản hồi dạng Streaming (Server-Sent Events - SSE)

Đầu điểm API chat streaming cho phép hiển thị câu trả lời dạng gõ chữ (typing effect) từng token giống như ChatGPT, giúp nâng cao trải nghiệm người dùng.

- **API**: `POST /api/v1/conversations/{conversationId}/chat/stream`
- **Headers**:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Content-Type: application/json`
  - `Accept: text/event-stream`
- **Payload**: `ChatRequest` (giống endpoint chat thường)
```json
{
  "question": "Quy trình xin nghỉ phép là gì?",
  "documentIds": [1, 2] // (Tùy chọn) lọc theo ID tài liệu
}
```

### 2.1. Cấu trúc dữ liệu luồng Stream (SSE Event Format)

Khi kết nối được thiết lập, Backend sẽ liên tiếp gửi các sự kiện dạng SSE (`data: {JSON_STRING}`).

#### Sự kiện đầu tiên (Event 1) - Trả về Trích dẫn tài liệu (Citations)
Sự kiện đầu tiên sẽ chứa danh sách các tài liệu tham khảo được tìm thấy, trường `answer` lúc này là một chuỗi rỗng `""`.
```sse
data: {"answer":"","citations":[{"documentId":1,"documentTitle":"Quy_trinh_nhan_su.pdf","pageNumber":3,"chunkIndex":0,"content":"Quy trình xin nghỉ phép bao gồm các bước..."}]}
```

#### Các sự kiện tiếp theo (Event 2+) - Trả về nội dung câu trả lời (Text Deltas)
Các sự kiện tiếp theo sẽ liên tục trả về từng phần của văn bản câu trả lời trong trường `answer`. Trường `citations` lúc này sẽ là `null`.
```sse
data: {"answer":"Quy","citations":null}

data: {"answer":" trình","citations":null}

data: {"answer":" xin","citations":null}
```

### 2.2. Hướng dẫn tích hợp trên Frontend (React JS)

Frontend có thể sử dụng API `fetch` tiêu chuẩn hoặc thư viện hỗ trợ SSE như `@microsoft/fetch-event-source` để gửi yêu cầu POST và đọc luồng dữ liệu:

```javascript
import { fetchEventSource } from '@microsoft/fetch-event-source';

const handleStreamChat = async (conversationId, question) => {
  let citations = [];
  let fullAnswer = "";

  await fetchEventSource(`/api/v1/conversations/${conversationId}/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'Accept': 'text/event-stream'
    },
    body: JSON.stringify({ question }),
    onmessage(event) {
      const data = JSON.parse(event.data);
      
      // 1. Kiểm tra sự kiện đầu tiên chứa citations
      if (data.citations && data.citations.length > 0) {
        citations = data.citations;
        updateCitationsUI(citations);
      }
      
      // 2. Cộng dồn câu trả lời dạng chữ
      if (data.answer) {
        fullAnswer += data.answer;
        updateChatUI(fullAnswer);
      }
    },
    onclose() {
      console.log("Stream closed. Full answer generated.");
    },
    onerror(err) {
      console.error("Stream error: ", err);
    }
  });
};
```

---

## 3. Tự động sinh Tiêu đề cuộc hội thoại (Conversation Title Generation)

Khi người dùng bắt đầu cuộc hội thoại mới (đang có tiêu đề mặc định như "New Chat" hay "Cuộc trò chuyện mới"):
1. Sau khi gửi tin nhắn đầu tiên thành công, hệ thống backend sẽ tự động chạy một luồng nền để sinh ra một tiêu đề ngắn gọn (từ 2 đến 5 từ) tóm tắt từ câu hỏi của người dùng.
2. Tiêu đề mới này sẽ được tự động lưu vào cơ sở dữ liệu.
3. **Ảnh hưởng tới Frontend**:
   - Khi gọi API chat thường hoặc chat stream lần đầu tiên, tiêu đề ở sidebar sẽ bị thay đổi ngầm dưới database.
   - Frontend nên thực hiện làm mới danh sách cuộc trò chuyện ở sidebar sau khi gửi tin nhắn đầu tiên thành công (hoặc định kỳ lắng nghe sự thay đổi) để cập nhật hiển thị tiêu đề mới nhất của phòng chat.

---

## 4. Header Hỗ trợ Debug: X-Correlation-ID

Mỗi một yêu cầu HTTP gửi lên backend sẽ được đính kèm một mã định danh yêu cầu duy nhất (`requestId`) trong MDC logs. 
- Backend trả về header **`X-Correlation-ID`** trong mọi response.
- Nếu gặp lỗi hoặc cần debug, Frontend có thể log lại mã `X-Correlation-ID` này để báo lại cho quản trị viên đối chiếu với file log hệ thống một cách nhanh chóng.
- Header này đã được khai báo exposed trong cấu hình CORS nên Frontend hoàn toàn có thể đọc được bằng cách gọi `response.headers.get('X-Correlation-ID')`.
