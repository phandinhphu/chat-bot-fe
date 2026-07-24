# 🚀 AI RAG Chatbot — Kế hoạch phát triển Frontend

> **Base URL:** `http://localhost:8080`  
> **Framework:** React 19 + Vite  
> **Ngày tạo:** 2026-07-21  
> **Trạng thái:** In Progress

---

## 📦 Tech Stack hiện có

| Thư viện | Version | Mục đích |
|---|---|---|
| `react` + `react-dom` | ^19 | Core framework |
| `react-router-dom` | ^7 | Client-side routing |
| `@tanstack/react-query` | ^5 | Server state management, caching, polling |
| `axios` | ^1 | HTTP client |
| `react-hook-form` | ^7 | Form management |
| `@hookform/resolvers` + `zod` | latest | Form validation schema |
| `tailwindcss` | ^4 | Styling |
| `shadcn` + `@base-ui/react` | latest | UI component primitives |
| `framer-motion` | ^12 | Animations & transitions |
| `lucide-react` | ^1 | Icon library |
| `react-markdown` + `rehype-highlight` | latest | Render Markdown từ AI response |
| `react-dropzone` | ^19 | Drag & drop file upload |
| `sonner` | ^2 | Toast notifications |
| `dayjs` | ^1 | Format timestamp |
| `next-themes` | ^0.4 | Dark/Light mode |
| `react-spinners` | ^0.17 | Loading spinners |
| `class-variance-authority` + `clsx` + `tailwind-merge` | latest | Utility styling |
| `@fontsource-variable/geist` | latest | Font Geist Variable |

---

## 🗂️ Cấu trúc thư mục đề xuất

```
src/
├── api/                    # Tất cả API calls + axios config
│   ├── axiosInstance.js    # Axios instance với interceptors
│   ├── authApi.js          # Auth endpoints
│   ├── conversationApi.js  # Conversation endpoints
│   ├── documentApi.js      # Document endpoints
│   └── chatApi.js          # Chat + Messages endpoints
│
├── components/
│   ├── ui/                 # Shadcn components (đã có)
│   ├── auth/               # Components cho Login/Register
│   ├── layout/             # AppLayout, Sidebar, Header
│   ├── conversation/       # ConversationItem, ConversationList
│   ├── document/           # DocumentItem, DocumentUpload, StatusBadge
│   └── chat/               # ChatMessage, ChatInput, Citations, TypingIndicator
│
├── hooks/                  # Custom React hooks
│   ├── useAuth.js
│   ├── useConversations.js
│   ├── useDocuments.js
│   └── useChat.js
│
├── pages/                  # Route-level pages
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   └── ChatPage.jsx
│
├── store/                  # Global state (Context API)
│   └── AuthContext.jsx
|
├── routes/
|
├── utils/                  # Helper functions
│   ├── formatFileSize.js
│   ├── formatDate.js
│   └── constants.js
│
└── lib/                    # Utilities (đã có — cn helper)
    └── utils.js
```

---

## 📋 Tổng quan các Phase

| Phase | Tên | Mô tả | Trạng thái |
|---|---|---|---|
| **1** | Project Setup & Foundation | Cấu hình dự án, axios, routing, theme | ⬜ |
| **2** | Authentication | Trang Login, Register, JWT management | ⬜ |
| **3** | Layout & Conversation | AppLayout, Sidebar, CRUD conversation | ⬜ |
| **4** | Document Management | Upload file, danh sách tài liệu, xóa | ⬜ |
| **5** | Document Polling | Theo dõi trạng thái xử lý tài liệu | ⬜ |
| **6** | Chat Interface | Gửi câu hỏi, hiển thị tin nhắn, Markdown | ⬜ |
| **7** | Polish & UX | Dark mode, animations, responsive, error states | ⬜ |

---

---

## Phase 1 — Project Setup & Foundation

> **Mục tiêu:** Thiết lập nền tảng vững chắc — axios interceptors, routing cơ bản, theme provider, cấu trúc thư mục.

### 1.1 Tạo cấu trúc thư mục

- [ ] Tạo các thư mục: `src/api/`, `src/hooks/`, `src/pages/`, `src/store/`, `src/utils/`
- [ ] Giữ nguyên `src/components/ui/` (đã có shadcn components)

### 1.2 Cấu hình Axios Instance (`src/api/axiosInstance.js`)

- [ ] Tạo axios instance với `baseURL = http://localhost:8080`
- [ ] **Request interceptor:** Tự động gắn `Authorization: Bearer <accessToken>` từ localStorage vào mọi request
- [ ] **Response interceptor — Xử lý 401 (token hết hạn):**
  - Khi nhận 401, gọi `POST /api/v1/auth/refresh` với `refreshToken`
  - Nếu refresh thành công: lưu token mới, retry request gốc
  - Nếu refresh thất bại: xóa token, redirect về `/login`
  - Xử lý **queue** để tránh gọi refresh nhiều lần song song
- [ ] Cấu hình `timeout`: 30 giây

```js
// Skeleton axiosInstance.js
const axiosInstance = axios.create({ baseURL: 'http://localhost:8080', timeout: 30000 });

// Request interceptor → gắn token
axiosInstance.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor → xử lý 401, refresh token + retry queue
axiosInstance.interceptors.response.use(
  response => response,
  async error => { /* refresh + retry logic */ }
);
```

### 1.3 Cấu hình React Router (`App.jsx`)

- [ ] Thiết lập `BrowserRouter` với các routes:
  - `/login` → `LoginPage`
  - `/register` → `RegisterPage`
  - `/` → redirect đến `/chat`
  - `/chat` → `ChatPage` (protected — empty state)
  - `/chat/:conversationId` → `ChatPage` (protected)
- [ ] Tạo **`ProtectedRoute`** component: kiểm tra `isAuthenticated`, redirect `/login` nếu chưa đăng nhập

### 1.4 AuthContext (`src/store/AuthContext.jsx`)

- [ ] Tạo Context với state: `{ user, isAuthenticated, isLoading }`
- [ ] Khởi tạo state từ `localStorage` khi app mount
- [ ] Hàm `login(data)`: lưu `accessToken`, `refreshToken`, `username`, `email` vào localStorage + update context
- [ ] Hàm `logout()`: gọi `POST /api/v1/auth/logout`, xóa localStorage, clear React Query cache, redirect `/login`

### 1.5 React Query Setup (`main.jsx`)

- [ ] Wrap app với `QueryClientProvider`
- [ ] Cấu hình `QueryClient`:
  - `staleTime`: 30 giây
  - `retry`: 1 lần
  - `refetchOnWindowFocus`: false

### 1.6 Utility Functions

- [ ] `src/utils/formatFileSize.js` — Convert bytes → `"2.5 MB"`, `"512 KB"`, `"1.2 GB"`
- [ ] `src/utils/formatDate.js` — Format ISO timestamp với `dayjs` → `"14:30 · 20/07/2026"`
- [ ] `src/utils/constants.js` — Hằng số:
  ```js
  export const MAX_CONVERSATIONS = 10;
  export const MAX_FILES_PER_CONVERSATION = 10;
  export const MAX_FILE_SIZE_MB = 10;
  export const ALLOWED_MIME_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
  export const POLL_INTERVAL_MS = 3000;
  export const MAX_POLL_DURATION_MS = 120000;
  ```

### 1.7 Theme Provider

- [ ] Wrap app với `ThemeProvider` từ `next-themes` (`attribute="class"`, `defaultTheme="system"`)
- [ ] Import Geist font trong `main.jsx`
- [ ] CSS variables dark/light đã có sẵn trong `index.css`

---

**✅ Tiêu chí hoàn thành Phase 1:**
- [ ] App khởi chạy không lỗi (`npm run dev`)
- [ ] Axios instance hoạt động, interceptor gắn token đúng
- [ ] Router điều hướng đúng các routes
- [ ] ProtectedRoute chặn unauthenticated users
- [ ] AuthContext khởi tạo đúng từ localStorage

---

---

## Phase 2 — Authentication

> **Mục tiêu:** Xây dựng trang Đăng ký, Đăng nhập hoàn chỉnh với validation, xử lý lỗi từ server và UX mượt.

### 2.1 API Layer (`src/api/authApi.js`)

- [ ] `register({ username, email, password })` → `POST /api/v1/auth/register`
- [ ] `login({ email, password })` → `POST /api/v1/auth/login`
- [ ] `refreshToken({ refreshToken })` → `POST /api/v1/auth/refresh`
- [ ] `logout({ refreshToken })` → `POST /api/v1/auth/logout`

> Response format của tất cả auth APIs: `{ success, message, data: { accessToken, refreshToken, tokenType, username, email } }`

### 2.2 Zod Schemas

- [ ] `loginSchema`: `email` (email, required) + `password` (min 1, required)
- [ ] `registerSchema`: `username` (min 3, max 50) + `email` (email, max 100) + `password` (min 6)

### 2.3 Trang Đăng nhập (`src/pages/LoginPage.jsx`)

- [ ] Form với 2 trường: `email`, `password`
- [ ] Validation client-side bằng `react-hook-form` + `zod`
- [ ] Hiển thị lỗi inline bên dưới mỗi field
- [ ] Submit → gọi `authApi.login()`:
  - Thành công → gọi `login(data)` từ AuthContext → navigate `/`
  - Lỗi 401 → `sonner` toast: "Email hoặc mật khẩu không đúng"
  - Lỗi 400 → parse `message` từ response → toast lỗi
- [ ] Loading state: disable button + spinner trong nút khi đang gọi API
- [ ] Password field: toggle show/hide với icon Eye/EyeOff từ lucide
- [ ] Link "Chưa có tài khoản? Đăng ký ngay" → navigate `/register`

### 2.4 Trang Đăng ký (`src/pages/RegisterPage.jsx`)

- [ ] Form 3 trường: `username`, `email`, `password`
- [ ] Validation theo `registerSchema`
- [ ] Submit → gọi `authApi.register()`:
  - Thành công → `login(data)` → navigate `/`
  - Lỗi 400 `"Email is already taken"` → toast lỗi cụ thể
  - Lỗi 400 `"Username is already taken"` → toast lỗi cụ thể
  - Lỗi validation khác → toast message từ server
- [ ] Loading + disabled state khi submit
- [ ] Link "Đã có tài khoản? Đăng nhập" → navigate `/login`

### 2.5 UI Design cho Auth Pages

- [ ] Layout: flex center toàn màn hình, gradient background
- [ ] Card với hiệu ứng glassmorphism
- [ ] Logo / app name ở đầu card
- [ ] Responsive: full-width card trên mobile

---

**✅ Tiêu chí hoàn thành Phase 2:**
- [ ] Đăng ký thành công → redirect về `/chat`
- [ ] Đăng nhập thành công → token lưu đúng vào localStorage
- [ ] Validation form hoạt động (client-side)
- [ ] Server-side errors hiển thị rõ qua toast
- [ ] Truy cập `/` khi chưa đăng nhập → redirect `/login`
- [ ] Truy cập `/login` khi đã đăng nhập → redirect `/`
- [ ] Logout xóa token, clear cache, redirect `/login`

---

---

## Phase 3 — Layout & Conversation Management

> **Mục tiêu:** Xây dựng layout chính (Sidebar + Content) và CRUD đầy đủ cho Conversations.

### 3.1 API Layer (`src/api/conversationApi.js`)

- [ ] `getConversations()` → `GET /api/v1/conversations`
- [ ] `createConversation({ title })` → `POST /api/v1/conversations`
- [ ] `updateConversation(id, { title })` → `PUT /api/v1/conversations/{id}`
- [ ] `deleteConversation(id)` → `DELETE /api/v1/conversations/{id}`

### 3.2 Custom Hook (`src/hooks/useConversations.js`)

- [ ] `useQuery` → `['conversations']` → `getConversations`
- [ ] `useMutation` cho create / update / delete, mỗi mutation `onSuccess` → `invalidateQueries(['conversations'])`
- [ ] Sau khi tạo conversation: navigate tới `/chat/:newId`
- [ ] Sau khi xóa conversation đang active: navigate về `/chat`

### 3.3 AppLayout (`src/components/layout/AppLayout.jsx`)

- [ ] Layout 2 cột: Sidebar (280px, fixed) + Main content (flex-1)
- [ ] Mobile: Sidebar ẩn, toggle bằng hamburger → dùng `Sheet` từ shadcn
- [ ] Outlet cho React Router

### 3.4 Header (`src/components/layout/Header.jsx`)

- [ ] Logo / Tên app bên trái
- [ ] Tên conversation đang active ở giữa (nếu có)
- [ ] Bên phải: Avatar user → Dropdown với "Đăng xuất" + Dark mode toggle

### 3.5 Sidebar (`src/components/layout/Sidebar.jsx`)

- [ ] Nút **"+ New Chat"** ở đầu sidebar
  - Click → mở `CreateConversationDialog`
  - Disabled hoặc hiển thị warning khi count = 10
- [ ] Danh sách conversations (mới nhất trên cùng)
- [ ] Loading skeleton (3–5 items) khi đang fetch
- [ ] Empty state khi chưa có conversation

### 3.6 ConversationItem (`src/components/conversation/ConversationItem.jsx`)

- [ ] Hiển thị title (truncate 1 dòng)
- [ ] Hiển thị ngày tạo (format: "20/07")
- [ ] Highlight / active state khi là conversation đang chọn
- [ ] Hover → hiện 2 nút icon: ✏️ Edit và 🗑️ Delete
- [ ] Click item → navigate `/chat/:id`

### 3.7 CreateConversationDialog

- [ ] Dialog với input title
- [ ] Validation: required, max 100 ký tự
- [ ] Submit → `createMutation.mutate({ title })` → navigate tới conversation mới
- [ ] Lỗi 400 giới hạn 10: toast cảnh báo

### 3.8 RenameConversationDialog

- [ ] Dialog với input prefill title hiện tại
- [ ] Validation: required, max 100 ký tự
- [ ] Submit → `updateMutation.mutate({ id, title })` → cập nhật danh sách

### 3.9 DeleteConversationDialog

- [ ] Sử dụng `Dialog` từ shadcn
- [ ] Warning message rõ ràng về cascade delete
- [ ] Nút "Xóa vĩnh viễn" màu destructive + nút "Hủy"
- [ ] Sau khi xóa: nếu đang active conversation bị xóa → navigate `/chat`

### 3.10 Empty States

- [ ] Sidebar: "Chưa có cuộc trò chuyện nào. Tạo mới để bắt đầu."
- [ ] Main content khi chưa chọn conversation: welcome screen

---

**✅ Tiêu chí hoàn thành Phase 3:**
- [ ] Danh sách conversations hiển thị đúng thứ tự
- [ ] Tạo / đổi tên / xóa hoạt động chính xác
- [ ] Navigate tới conversation sau khi tạo
- [ ] Giới hạn 10 conversations enforce ở UI
- [ ] Sidebar responsive (collapse trên mobile)
- [ ] Skeleton loading hiển thị khi đang fetch

---

---

## Phase 4 — Document Management

> **Mục tiêu:** Upload tài liệu vào conversation, xem danh sách, xóa tài liệu với UX rõ ràng.

### 4.1 API Layer (`src/api/documentApi.js`)

- [ ] `uploadDocument(conversationId, file, onProgress)` → `POST /api/v1/conversations/{id}/documents` (multipart/form-data)
  - Truyền `onUploadProgress` callback vào axios config để track tiến trình
  - **KHÔNG set Content-Type header thủ công**
- [ ] `getDocuments(conversationId)` → `GET /api/v1/conversations/{id}/documents`
- [ ] `deleteDocument(documentId)` → `DELETE /api/v1/documents/{id}`

### 4.2 Custom Hook (`src/hooks/useDocuments.js`)

- [ ] `useQuery` → `['documents', conversationId]` → `getDocuments`
- [ ] `uploadMutation`: sau success → invalidate query
- [ ] `deleteMutation`: sau success → invalidate query

### 4.3 Document Panel (trong ChatPage)

- [ ] Panel hiển thị ở trên cùng hoặc side panel bên phải
- [ ] Toggle show/hide (collapsible)
- [ ] Header: "Tài liệu ({count}/10)" + nút Upload

### 4.4 DocumentUpload Component (`src/components/document/DocumentUpload.jsx`)

- [ ] Dùng `react-dropzone`:
  - `accept`: `{ 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-...': ['.docx'], 'text/plain': ['.txt'] }`
  - `maxSize`: 10 * 1024 * 1024 (10 MB)
  - `maxFiles`: 1 (upload từng file)
- [ ] Client-side validation trước upload:
  - Kích thước > 10 MB → toast lỗi ngay
  - MIME type không hợp lệ → toast lỗi ngay
- [ ] Upload progress bar (0–100%) dùng axios `onUploadProgress`
- [ ] Disabled hoàn toàn khi `count >= 10`

### 4.5 DocumentItem (`src/components/document/DocumentItem.jsx`)

- [ ] Icon theo loại file: 📄 PDF / 📝 DOCX / 📃 TXT
- [ ] Tên file (truncate)
- [ ] Kích thước (format human-readable bằng `formatFileSize`)
- [ ] Ngày upload (format bằng `dayjs`)
- [ ] `StatusBadge` component
- [ ] Nút xóa (icon trash) với tooltip

### 4.6 StatusBadge (`src/components/document/StatusBadge.jsx`)

| Status | Màu badge | Icon | Text hiển thị |
|---|---|---|---|
| `UPLOADED` | Xám | `Clock` | "Đang chờ" |
| `PROCESSING` | Vàng/Amber | `Loader2` (spin) | "Đang xử lý..." |
| `READY` | Xanh lá | `CheckCircle2` | "Sẵn sàng" |
| `FAILED` | Đỏ | `XCircle` | "Thất bại" |

### 4.7 DeleteDocumentDialog

- [ ] Confirmation dialog: "Xóa tài liệu này sẽ xóa toàn bộ dữ liệu đã trích xuất. AI sẽ không còn truy cập được nội dung này."
- [ ] Sau khi xóa: invalidate query, cập nhật danh sách

### 4.8 Xử lý lỗi Upload (toast messages)

- [ ] 400 file rỗng: "Vui lòng chọn file"
- [ ] 400 > 10 MB: "File vượt quá giới hạn 10 MB"
- [ ] 400 sai định dạng: "Định dạng không hỗ trợ. Chỉ chấp nhận PDF, DOCX, TXT"
- [ ] 400 đủ 10 files: "Conversation đã đạt giới hạn 10 tài liệu"
- [ ] 403: "Bạn không có quyền thực hiện thao tác này"

---

**✅ Tiêu chí hoàn thành Phase 4:**
- [ ] Upload PDF / DOCX / TXT thành công
- [ ] Progress bar hiển thị khi upload
- [ ] Client-side reject file sai định dạng / quá lớn
- [ ] Danh sách tài liệu hiển thị với status badge đúng
- [ ] Xóa tài liệu có confirmation, cập nhật ngay
- [ ] Disabled upload khi đủ 10 files

---

---

## Phase 5 — Document Status Polling

> **Mục tiêu:** Tự động polling để cập nhật status tài liệu từ `UPLOADED` → `PROCESSING` → `READY/FAILED`.

### 5.1 Polling với React Query `refetchInterval`

- [ ] Trong `useDocuments` hook, thêm `refetchInterval` điều kiện:

```js
refetchInterval: (query) => {
  const docs = query.state.data;
  if (!docs) return false;
  const hasProcessing = docs.some(
    d => d.status === 'UPLOADED' || d.status === 'PROCESSING'
  );
  return hasProcessing ? POLL_INTERVAL_MS : false; // 3000ms
},
refetchIntervalInBackground: false, // Chỉ poll khi tab active
```

### 5.2 Timeout Polling (tùy chọn nâng cao)

- [ ] Track thời gian upload document
- [ ] Nếu vẫn chưa READY sau `MAX_POLL_DURATION_MS` (120s): hiển thị warning "Xử lý đang mất nhiều thời gian hơn dự kiến"

### 5.3 UI Transitions khi Status Thay Đổi

- [ ] Khi document từ PROCESSING → READY: toast success "✅ Tài liệu [tên] đã sẵn sàng!"
- [ ] Khi document từ PROCESSING → FAILED: toast error "❌ Xử lý [tên] thất bại. Vui lòng xóa và upload lại."
- [ ] Sử dụng `useEffect` + `useRef` để so sánh status trước và sau mỗi refetch

### 5.4 Warning Banner khi Chat với Document đang xử lý

- [ ] Nếu có bất kỳ document nào status = `PROCESSING` hoặc `UPLOADED`:
  - Hiển thị banner vàng phía trên chat input: "⚠️ Một số tài liệu đang được xử lý và chưa thể được dùng để trả lời"
- [ ] Banner tự ẩn khi tất cả documents = READY hoặc FAILED

---

**✅ Tiêu chí hoàn thành Phase 5:**
- [ ] Upload file → status badge tự động cập nhật theo thời gian thực (polling)
- [ ] Polling dừng ngay khi tất cả documents READY hoặc FAILED
- [ ] Toast notification khi status thay đổi
- [ ] Warning banner hiển thị khi chat với documents đang xử lý

---

---

## Phase 6 — Chat Interface

> **Mục tiêu:** Giao diện chat đầy đủ — gửi câu hỏi, nhận trả lời AI, render Markdown, hiển thị citations.

### 6.1 API Layer (`src/api/chatApi.js`)

- [ ] `sendMessage(conversationId, { question, documentIds })` → `POST /api/v1/conversations/{id}/chat`
  - `documentIds`: mảng ID documents để filter (nếu rỗng = tìm tất cả)
- [ ] `getMessages(conversationId)` → `GET /api/v1/conversations/{id}/messages`

### 6.2 Custom Hook (`src/hooks/useChat.js`)

```js
// Load message history (cũ nhất → mới nhất)
const { data: messages, isLoading: isLoadingHistory } = useQuery({
  queryKey: ['messages', conversationId],
  queryFn: () => chatApi.getMessages(conversationId),
  enabled: !!conversationId,
});

// Send message
const { mutate: sendMessage, isPending: isSending } = useMutation({
  mutationFn: chatApi.sendMessage,
  onMutate: async ({ question }) => {
    // Optimistic update: thêm user message vào cache ngay
    await queryClient.cancelQueries(['messages', conversationId]);
    const previous = queryClient.getQueryData(['messages', conversationId]);
    queryClient.setQueryData(['messages', conversationId], old => [
      ...(old ?? []),
      { id: Date.now(), role: 'USER', content: question, createdAt: new Date().toISOString() }
    ]);
    return { previous };
  },
  onSuccess: (data) => {
    // Append AI message vào cache
    queryClient.setQueryData(['messages', conversationId], old => [
      ...(old ?? []),
      { id: Date.now() + 1, role: 'ASSISTANT', content: data.answer, citations: data.citations, createdAt: new Date().toISOString() }
    ]);
  },
  onError: (err, vars, ctx) => {
    // Rollback optimistic update
    queryClient.setQueryData(['messages', conversationId], ctx.previous);
  }
});
```

### 6.3 ChatPage Layout

- [ ] Main area chia 3 vùng:
  1. **Document Panel** (collapsible, top hoặc side)
  2. **Message List** (flex-1, scrollable)
  3. **Chat Input** (fixed bottom)
- [ ] Auto scroll to bottom khi messages thay đổi (dùng `useEffect` + `ref.scrollIntoView`)

### 6.4 MessageList (`src/components/chat/MessageList.jsx`)

- [ ] Render messages theo thứ tự cũ → mới
- [ ] Loading skeleton khi `isLoadingHistory = true`
- [ ] Empty state: "Chưa có tin nhắn. Hãy đặt câu hỏi đầu tiên!"
- [ ] `TypingIndicator` xuất hiện ở cuối khi `isSending = true`
- [ ] `useEffect` + `useRef` để auto scroll to bottom

### 6.5 ChatMessage (`src/components/chat/ChatMessage.jsx`)

**USER bubble:**
- [ ] Align right, màu primary (xanh lam)
- [ ] Text thuần, không render Markdown
- [ ] Timestamp dưới message

**ASSISTANT bubble:**
- [ ] Align left, màu muted/secondary
- [ ] **Render Markdown** với `react-markdown`:
  - Plugin `rehype-highlight` cho code blocks syntax highlight
  - Style cho `pre`, `code`, `h1-h6`, `ul`, `ol`, `blockquote`
- [ ] Timestamp dưới message
- [ ] `Citations` component nếu có citations

### 6.6 Citations (`src/components/chat/Citations.jsx`)

- [ ] Collapsible (mặc định ẩn)
- [ ] Toggle button: "📎 X nguồn tham khảo" / "Ẩn nguồn"
- [ ] Mỗi citation item:
  - Tên tài liệu
  - Trang số (nếu `pageNumber !== null`)
  - Preview content (truncate 150 chars)
- [ ] Ẩn hoàn toàn nếu `citations.length === 0`
- [ ] Animation toggle với `framer-motion`

### 6.7 TypingIndicator (`src/components/chat/TypingIndicator.jsx`)

- [ ] 3 chấm nhảy (bounce animation với `framer-motion`)
- [ ] Styled như ASSISTANT bubble

### 6.8 ChatInput (`src/components/chat/ChatInput.jsx`)

- [ ] `Textarea` tự động resize (min 1 dòng, max 4 dòng)
- [ ] Phím Enter → submit; Shift+Enter → xuống dòng mới
- [ ] Nút gửi: icon `Send` từ lucide
- [ ] Disabled khi: input rỗng, đang chờ AI (`isSending`), hoặc conversation chưa có tài liệu nào READY
- [ ] Spinner nhỏ trên nút gửi khi `isSending`
- [ ] **Document Filter** (optional):
  - Dropdown hoặc chips chọn documents để filter
  - Hiển thị "Đang tìm trong: [tên file]" khi có filter

### 6.9 Các Special Response Messages

- [ ] `"Conversation này chưa có tài liệu."` → render với icon cảnh báo, gợi ý upload
- [ ] `"Tôi không tìm thấy thông tin liên quan..."` → italic, màu muted
- [ ] Lỗi 500 từ server → toast "Có lỗi xảy ra phía server. Vui lòng thử lại."

---

**✅ Tiêu chí hoàn thành Phase 6:**
- [ ] Gửi câu hỏi, nhận trả lời AI và hiển thị
- [ ] Optimistic update: user message xuất hiện ngay khi gửi
- [ ] Markdown render đúng (code block, bold, list, header)
- [ ] Typing indicator trong khi chờ AI
- [ ] Citations hiển thị và collapse được
- [ ] Auto scroll to bottom khi có message mới
- [ ] Load history khi chuyển conversation

---

---

## Phase 7 — Polish, UX & Error Handling

> **Mục tiêu:** Hoàn thiện trải nghiệm người dùng, dark mode, responsive, xử lý edge cases.

### 7.1 Dark Mode

- [ ] Toggle button trong Header (Sun/Moon icon từ lucide)
- [ ] `next-themes` lưu preference vào localStorage
- [ ] Verify toàn bộ components hiển thị đúng ở dark mode
- [ ] Đảm bảo contrast đủ cho accessibility

### 7.2 Animations với Framer Motion

- [ ] Message mới: slide + fade in từ dưới lên
- [ ] Conversation item mới tạo: fade in trong sidebar
- [ ] Dialog open/close: scale + opacity
- [ ] Document panel toggle: slide up/down
- [ ] Typing indicator: bounce 3 dots

### 7.3 Responsive Design

| Breakpoint | Layout |
|---|---|
| Mobile < 768px | Sidebar ẩn, toggle bằng hamburger → `Sheet` overlay |
| Tablet 768–1024px | Sidebar thu gọn (icon only) hoặc overlay |
| Desktop > 1024px | Layout 2 cột cố định |

- [ ] Chat input full-width trên mobile
- [ ] Document panel dạng modal/drawer trên mobile

### 7.4 Error Handling toàn diện

- [ ] React Error Boundary wrap `ChatPage`
- [ ] Network error: hiển thị "Không thể kết nối đến server" với nút Retry
- [ ] 404 conversation (URL trực tiếp): redirect về `/chat`
- [ ] Token hết hạn → auto refresh → retry (đã xử lý trong interceptor)
- [ ] Refresh token hết hạn / bị revoke → force logout với thông báo

### 7.5 Loading States đồng bộ

- [ ] Skeleton cho conversation list
- [ ] Skeleton cho message history
- [ ] Skeleton cho document list
- [ ] Spinner cho auth forms
- [ ] Progress bar cho file upload

### 7.6 Accessibility (A11y cơ bản)

- [ ] `aria-label` cho icon-only buttons
- [ ] Focus trap trong Dialog/Sheet
- [ ] `aria-live="polite"` cho khu vực messages
- [ ] Keyboard: Tab navigation, Enter để submit

### 7.7 Performance Optimization

- [ ] `React.lazy` + `Suspense` cho `LoginPage`, `RegisterPage`
- [ ] `React.memo` cho `ConversationItem`, `DocumentItem`, `ChatMessage`
- [ ] `useCallback` cho handlers trong danh sách
- [ ] Tránh render không cần thiết bằng `useMemo`

### 7.8 Final Integration Test Checklist

- [ ] Flow đầy đủ: Register → Login → New conversation → Upload PDF → Chờ READY → Hỏi → Xem citations → Logout
- [ ] Token expiry: để token hết hạn → gửi request → auto refresh → request thành công
- [ ] Giới hạn 10 conversations: UI disable đúng lúc
- [ ] Giới hạn 10 files: UI disable đúng lúc
- [ ] Upload file > 10MB: client reject ngay
- [ ] Upload file sai định dạng: client reject ngay
- [ ] Xóa conversation: cascade xóa, navigate đúng
- [ ] Dark mode: toggle và persist
- [ ] Responsive: test trên 3 breakpoint

---

**✅ Tiêu chí hoàn thành Phase 7 (và toàn bộ dự án):**
- [ ] Toàn bộ Integration Test Checklist pass
- [ ] Không có console error/warning không xử lý
- [ ] Dark mode hoạt động đúng
- [ ] Responsive trên mobile/tablet/desktop
- [ ] Animations mượt, không gây lag

---

---

## 📌 Business Rules quan trọng cần nhớ

| Rule | Xử lý ở đâu |
|---|---|
| Max 10 conversations / user | Disable nút "New Chat" trong Sidebar |
| Max 10 files / conversation | Disable `DocumentUpload` khi count >= 10 |
| Max 10 MB / file | Client-side validate trong `onDrop` |
| Chỉ PDF, DOCX, TXT | `accept` trong `useDropzone` + client validate |
| Refresh token rotation (1 lần dùng) | Axios interceptor với retry queue |
| Token reuse attack → force logout | Interceptor detect 401 liên tục → logout |
| Xóa conversation = cascade delete vĩnh viễn | Confirmation dialog bắt buộc |
| Document FAILED không tự retry | Hướng dẫn user xóa và upload lại |
| AI không trả lời ngoài tài liệu | Hiển thị message phù hợp thay vì error |
| Message history: cũ nhất → mới nhất | Đảm bảo render đúng thứ tự từ trên xuống |
| `documentIds = []` = tìm tất cả tài liệu | Default behavior của chat API |
| `storage_path` ẩn | Server không trả về, không cần xử lý |

---

## 🔗 API Reference nhanh

| Action | Method | Endpoint |
|---|---|---|
| Đăng ký | POST | `/api/v1/auth/register` |
| Đăng nhập | POST | `/api/v1/auth/login` |
| Refresh token | POST | `/api/v1/auth/refresh` |
| Đăng xuất | POST | `/api/v1/auth/logout` |
| Lấy conversations | GET | `/api/v1/conversations` |
| Tạo conversation | POST | `/api/v1/conversations` |
| Đổi tên conversation | PUT | `/api/v1/conversations/{id}` |
| Xóa conversation | DELETE | `/api/v1/conversations/{id}` |
| Upload tài liệu | POST | `/api/v1/conversations/{id}/documents` |
| Lấy danh sách tài liệu | GET | `/api/v1/conversations/{id}/documents` |
| Xóa tài liệu | DELETE | `/api/v1/documents/{id}` |
| Gửi câu hỏi (chat) | POST | `/api/v1/conversations/{id}/chat` |
| Lấy lịch sử chat | GET | `/api/v1/conversations/{id}/messages` |

---

## 📊 Progress Tracker

```
Phase 1 — Foundation       [ ] [ ] [ ] [ ] [ ] [ ] [ ]  0/7 tasks
Phase 2 — Authentication   [ ] [ ] [ ] [ ] [ ] [ ] [ ]  0/7 tasks  
Phase 3 — Conversation     [ ] [ ] [ ] [ ] [ ] [ ] [ ]  0/7 tasks
Phase 4 — Documents        [ ] [ ] [ ] [ ] [ ] [ ] [ ]  0/7 tasks
Phase 5 — Polling          [ ] [ ] [ ] [ ]              0/4 tasks
Phase 6 — Chat             [ ] [ ] [ ] [ ] [ ] [ ] [ ]  0/7 tasks
Phase 7 — Polish           [ ] [ ] [ ] [ ] [ ] [ ] [ ]  0/7 tasks
```
