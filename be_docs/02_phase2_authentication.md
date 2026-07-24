# Phase 2 — Authentication (Bảo mật & Xác thực)

> Hệ thống dùng **JWT (JSON Web Token)** kết hợp với **Refresh Token Rotation**.  
> Access token có thời hạn ngắn. Refresh token có thời hạn dài và chỉ dùng 1 lần (xoay vòng).

---

## 1. Đăng ký tài khoản

### API

```
POST /api/v1/auth/register
Content-Type: application/json
```

### Request Body

```json
{
  "username": "nguyenvan",
  "email": "nguyenvan@gmail.com",
  "password": "123456"
}
```

### Validation Rules

| Field      | Ràng buộc                                    | Lỗi nếu vi phạm                              |
|------------|----------------------------------------------|----------------------------------------------|
| `username` | NotBlank, độ dài 3–50 ký tự                  | "Username is required" / "Username must be between 3 and 50 characters" |
| `email`    | NotBlank, đúng định dạng email, max 100 ký tự | "Email is required" / "Email is invalid"     |
| `password` | NotBlank, tối thiểu 6 ký tự                  | "Password is required" / "Password must be at least 6 characters" |

### Response thành công (201 Created)

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
    "tokenType": "Bearer",
    "username": "nguyenvan",
    "email": "nguyenvan@gmail.com"
  }
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                         | `message`                       |
|-------------|------------------------------------|---------------------------------|
| 400         | Email đã tồn tại                   | `"Email is already taken"`      |
| 400         | Username đã tồn tại                | `"Username is already taken"`   |
| 400         | Validation thất bại                | Danh sách lỗi, ngăn bởi `"; "` |

### Logic nghiệp vụ

1. Kiểm tra email đã tồn tại chưa → nếu có, throw `400`
2. Kiểm tra username đã tồn tại chưa → nếu có, throw `400`
3. Mã hoá password bằng **BCrypt**
4. Lưu User vào DB với role mặc định `ROLE_USER`
5. Tạo **access token** (JWT, ngắn hạn)
6. Tạo **refresh token** (UUID ngẫu nhiên, lưu vào DB, có `expiry_date`)
7. Trả về cả hai token cùng thông tin user

---

## 2. Đăng nhập

### API

```
POST /api/v1/auth/login
Content-Type: application/json
```

### Request Body

```json
{
  "email": "nguyenvan@gmail.com",
  "password": "123456"
}
```

### Validation Rules

| Field      | Ràng buộc                    | Lỗi nếu vi phạm            |
|------------|------------------------------|----------------------------|
| `email`    | NotBlank, đúng định dạng email | "Email is required" / "Email is invalid" |
| `password` | NotBlank                     | "Password is required"     |

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
    "tokenType": "Bearer",
    "username": "nguyenvan",
    "email": "nguyenvan@gmail.com"
  }
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                         | `message`                          |
|-------------|------------------------------------|------------------------------------|
| 400         | Validation thất bại                | Danh sách lỗi                      |
| 401         | Sai email hoặc password            | `"Invalid email or password"`      |

### Logic nghiệp vụ

1. Xác thực email + password qua Spring Security `AuthenticationManager`
2. Nếu đúng → tạo access token + refresh token mới
3. Trả về token và thông tin user

---

## 3. Làm mới token (Refresh)

> Khi `accessToken` hết hạn, Frontend gọi API này để lấy token mới mà **không cần đăng nhập lại**.

### API

```
POST /api/v1/auth/refresh
Content-Type: application/json
```

### Request Body

```json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGci_MỚI...",
    "refreshToken": "660e9500-f30c-52e5-b827-557766551111",
    "tokenType": "Bearer",
    "username": "nguyenvan",
    "email": "nguyenvan@gmail.com"
  }
}
```

### Các lỗi có thể xảy ra

| HTTP Status | Trường hợp                           | `message`                                                |
|-------------|--------------------------------------|----------------------------------------------------------|
| 401         | Token không tồn tại                  | `"Invalid refresh token"`                                |
| 401         | Token đã bị thu hồi (tái sử dụng)   | `"Refresh token has been revoked. Please login again."`  |
| 401         | Token đã hết hạn                     | `"Refresh token has expired. Please login again."`       |

### Logic nghiệp vụ — Refresh Token Rotation

1. Tìm refresh token trong DB
2. Nếu không tồn tại → `401 Invalid refresh token`
3. Nếu `revoked = true` → **phát hiện tấn công tái sử dụng** → xóa **toàn bộ** refresh token của user đó → `401`
4. Nếu `expiryDate` đã qua → xóa token → `401`
5. Đánh dấu token cũ là `revoked = true`
6. Tạo access token MỚI + refresh token MỚI
7. Trả về cả hai token mới

> **Business Rule:** Mỗi refresh token chỉ dùng được **một lần**. Sau khi dùng, token cũ bị vô hiệu hoá ngay lập tức.

---

## 4. Đăng xuất

### API

```
POST /api/v1/auth/logout
Content-Type: application/json
```

### Request Body

```json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Response thành công (200 OK)

```json
{
  "success": true,
  "message": "Logged out successfully",
  "data": null
}
```

### Logic nghiệp vụ

1. Tìm refresh token trong DB
2. Nếu tìm thấy → đánh dấu `revoked = true`
3. Nếu không tìm thấy → vẫn trả về thành công (idempotent)
4. Frontend xóa `accessToken` và `refreshToken` khỏi storage

---

## 5. Cách Frontend sử dụng JWT

### Lưu token

```javascript
// Sau khi đăng nhập / đăng ký
localStorage.setItem('accessToken', data.accessToken);
localStorage.setItem('refreshToken', data.refreshToken);
```

### Gửi request có xác thực

```javascript
headers: {
  'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
  'Content-Type': 'application/json'
}
```

### Xử lý token hết hạn (Interceptor)

```
Khi API trả về 401
  → Gọi POST /api/v1/auth/refresh với refreshToken hiện có
  → Nếu thành công: lưu token mới, retry request gốc
  → Nếu thất bại: xóa token, chuyển người dùng về trang Login
```

---

## 6. Business Rules tổng hợp

| Rule                  | Chi tiết                                             |
|-----------------------|------------------------------------------------------|
| Email unique          | Không cho phép 2 tài khoản cùng email               |
| Username unique       | Không cho phép 2 tài khoản cùng username            |
| Password hashing      | BCrypt — Frontend không bao giờ thấy raw password   |
| Role mặc định         | `ROLE_USER` — không có admin UI trong Phase 7        |
| Refresh token rotation| Mỗi token dùng 1 lần, sau khi refresh token cũ bị revoke |
| Token reuse attack    | Nếu token đã revoked bị tái sử dụng → xóa toàn bộ token của user |
| Logout = revoke token | Chỉ revoke refresh token; access token vẫn hợp lệ đến khi hết hạn |
