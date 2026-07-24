# Phase 5 — Document Processing (Xử lý tài liệu — RAG Ingestion Pipeline)

> Phase này **không có REST API trực tiếp** cho Frontend.  
> Nó chạy hoàn toàn **bất đồng bộ (async)** ở phía server sau khi upload thành công.  
> Frontend chỉ cần biết để **hiểu trạng thái `status`** và hiển thị phù hợp.

---

## 1. Tổng quan Pipeline xử lý

Sau khi file được lưu lên disk, hệ thống tự động kích hoạt pipeline:

```
[File trên disk]
       ↓
 PROCESSING  ←── Cập nhật status
       ↓
[1. Extract Text]  ←── Apache Tika đọc PDF/DOCX/TXT → raw text
       ↓
[2. Clean Text]    ←── Chuẩn hoá, xóa ký tự thừa
       ↓
[3. Chunk Text]    ←── Chia nhỏ thành các đoạn (chunks)
       ↓
[4. Embed Chunks]  ←── Gọi Ollama nomic-embed-text → vector 768 chiều
       ↓
[5. Save Chunks]   ←── Lưu vào PostgreSQL (pgvector HNSW index)
       ↓
   READY      ←── Cập nhật status
   (hoặc FAILED nếu có lỗi)
```

---

## 2. Chi tiết từng bước

### Bước 1: Extract Text

**Công nghệ:** Apache Tika

| Định dạng | Thư viện đọc               |
|-----------|-----------------------------|
| PDF       | Apache PDFBox (qua Tika)    |
| DOCX      | Apache POI (qua Tika)       |
| TXT       | Đọc thẳng                   |

- Input: đường dẫn file trên disk
- Output: chuỗi text thô (raw text)

---

### Bước 2: Clean Text

Chuẩn hoá text để tăng chất lượng embedding:

- Xóa ký tự đặc biệt không cần thiết
- Chuẩn hoá khoảng trắng, xuống dòng
- Xóa các đoạn text quá ngắn hoặc không có ý nghĩa

---

### Bước 3: Chunk Text (Phân đoạn)

**Công nghệ:** Spring AI `TokenTextSplitter`

| Tham số               | Giá trị mặc định | Mô tả                                       |
|-----------------------|-----------------|---------------------------------------------|
| `chunkSize`           | **512 tokens**  | Số token tối đa mỗi chunk                   |
| `chunkOverlap`        | **50 tokens**   | Số token chồng lấp giữa các chunk liên tiếp |
| `minChunkSize`        | **100 chars**   | Chunk ngắn hơn bị bỏ qua                    |
| Separator             | `.`, ` `, `!`, `?`, `,`, `\n`, `\r` | Điểm ưu tiên cắt     |

**Tại sao cần overlap?**  
Đảm bảo thông tin ở ranh giới giữa hai chunk không bị mất — tăng độ chính xác khi tìm kiếm.

**Kết quả:** Danh sách `DocumentChunk` với:
- `chunkIndex`: số thứ tự (0, 1, 2, ...)
- `content`: nội dung đoạn văn bản
- `pageNumber`: số trang (nếu file hỗ trợ)

---

### Bước 4: Embed Chunks

**Công nghệ:** Ollama `nomic-embed-text` model

- Mỗi chunk được gọi API Ollama để tạo **vector embedding 768 chiều**
- Vector này đại diện cho "ý nghĩa ngữ nghĩa" của đoạn text
- Nếu có lỗi trong bất kỳ chunk nào → toàn bộ pipeline bị đánh dấu `FAILED`

---

### Bước 5: Save Chunks

- Lưu tất cả `DocumentChunk` vào PostgreSQL
- Vector được lưu với kiểu dữ liệu `VECTOR(768)` (pgvector extension)
- Dùng **HNSW index** để tìm kiếm vector nhanh

---

## 3. Trạng thái Document từ góc nhìn Frontend

### Vòng đời

| Trạng thái   | Khi nào xảy ra                              | Frontend nên làm gì                          |
|--------------|---------------------------------------------|----------------------------------------------|
| `UPLOADED`   | Ngay sau khi upload API trả về              | Hiển thị "Đang chờ xử lý", bắt đầu polling  |
| `PROCESSING` | Khi pipeline bắt đầu chạy (vài ms sau)     | Hiển thị spinner/loading                    |
| `READY`      | Pipeline hoàn tất thành công               | Hiển thị "Sẵn sàng" — cho phép chat        |
| `FAILED`     | Có lỗi trong pipeline                      | Hiển thị "Lỗi xử lý" — đề nghị xóa và thử lại |

---

## 4. Gợi ý Polling Strategy cho Frontend

Vì không có WebSocket, Frontend cần **polling** để cập nhật trạng thái:

```javascript
async function waitForDocumentReady(conversationId, documentId) {
  const POLL_INTERVAL_MS = 3000;   // 3 giây
  const MAX_WAIT_MS = 120000;      // Tối đa 2 phút
  const startTime = Date.now();

  while (Date.now() - startTime < MAX_WAIT_MS) {
    await sleep(POLL_INTERVAL_MS);
    
    const response = await fetch(
      `/api/v1/conversations/${conversationId}/documents`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const { data: docs } = await response.json();
    const doc = docs.find(d => d.id === documentId);

    if (!doc) return { status: 'NOT_FOUND' };
    if (doc.status === 'READY') return { status: 'READY' };
    if (doc.status === 'FAILED') return { status: 'FAILED' };
    // Nếu vẫn UPLOADED hoặc PROCESSING → tiếp tục poll
  }
  
  return { status: 'TIMEOUT' };
}
```

**Thời gian xử lý ước tính:**

| Kích thước file | Số trang ước tính | Thời gian ước tính |
|-----------------|-------------------|--------------------|
| < 1 MB          | 1–10 trang        | 5–30 giây          |
| 1–5 MB          | 10–50 trang       | 30–120 giây        |
| 5–10 MB         | 50+ trang         | 1–3 phút           |

> Thời gian phụ thuộc vào tài nguyên server và tốc độ Ollama.

---

## 5. Dữ liệu Chunk xuất hiện ở đâu trong Frontend?

Chunk không được hiển thị trực tiếp, nhưng xuất hiện gián tiếp dưới dạng **citations** trong Chat response:

```json
"citations": [
  {
    "documentId": 10,
    "documentTitle": "SpringBoot_Guide.pdf",
    "pageNumber": 5,
    "chunkIndex": 12,
    "content": "Spring Bean là một đối tượng được quản lý bởi Spring IoC Container..."
  }
]
```

Frontend có thể dùng dữ liệu này để:
- Hiển thị **"Nguồn tham khảo"** dưới mỗi câu trả lời
- Cho phép người dùng click để xem đoạn văn gốc
- Hiển thị tên tài liệu và số trang

---

## 6. Business Rules

| Rule                          | Chi tiết                                                              |
|-------------------------------|-----------------------------------------------------------------------|
| Async processing              | Pipeline chạy trong thread pool riêng, không block upload response    |
| FAILED là terminal state      | Document ở trạng thái FAILED không tự retry — user phải xóa và upload lại |
| Chunk size cố định            | 512 tokens với 50 token overlap — không thể cấu hình từ Frontend      |
| Embedding model cố định       | `nomic-embed-text` (768 chiều) — không thể đổi từ Frontend            |
| File FAILED vẫn có thể xóa   | Frontend nên cho phép xóa document dù status = FAILED                 |
| Document chưa READY thì chat vẫn được | Nhưng AI sẽ không có context từ document đó                  |

---

## 7. Gợi ý UX

- Hiển thị **progress indicator** cấp độ tài liệu (không phải toàn bộ conversation)
- Khi có document mới upload, **tự động refresh** danh sách sau mỗi vài giây cho đến khi READY
- Khi document = FAILED, hiển thị tooltip: "Tài liệu này không thể xử lý. Hãy xóa và thử upload lại."
- Khi chat trong khi có document đang PROCESSING, có thể hiển thị warning: "Một số tài liệu đang được xử lý và chưa thể dùng để trả lời"
