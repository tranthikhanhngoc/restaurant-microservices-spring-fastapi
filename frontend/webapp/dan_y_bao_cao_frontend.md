# DÀN Ý BÁO CÁO: KIẾN TRÚC VÀ CÔNG NGHỆ FRONTEND WEB APP

> Dự án: Hệ thống quản lý nhà hàng — Luận văn mạng máy tính  
> Thư mục: `frontend/webapp`  
> Framework: **React 19 + Vite**

---

## 1. TỔNG QUAN CÔNG NGHỆ VÀ CÔNG CỤ XÂY DỰNG

### 1.1. Môi trường & Build Tool

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| **React** | ^19.2.0 | Thư viện xây dựng giao diện người dùng (UI) |
| **ReactDOM** | ^19.2.0 | Render React vào DOM trình duyệt |
| **Vite** (rolldown-vite) | 7.2.5 | Build tool hiệu năng cao, thay thế Webpack |
| **ESLint** | ^9.39.1 | Kiểm tra chất lượng mã nguồn |

**Giải thích:**  
- Dự án dùng **Vite** thay vì Create React App để có tốc độ khởi động dev server nhanh (HMR), build production tối ưu.  
- File cấu hình: `vite.config.js`, `eslint.config.js`.  
- Entry point: `index.html` → `src/main.jsx` → `src/App.jsx`.

---

## 2. XÁC THỰC VÀ PHÂN QUYỀN (AUTHENTICATION & AUTHORIZATION)

### 2.1. Clerk — Dịch vụ xác thực bên thứ ba

**Thư viện:** `@clerk/clerk-react` ^5.59.3, `@clerk/themes` ^2.4.47

**Cơ chế hoạt động:**
- `ClerkProvider` bọc toàn bộ ứng dụng ở `App.jsx`, cung cấp context xác thực toàn cục.
- Sau khi đăng nhập/đăng ký, Clerk redirect về `/auth-callback` để xử lý logic phân quyền.
- Phân quyền dựa trên `user.publicMetadata.role` (admin, staff, receptionist, chef, shipper, waiter...).

**Các hooks Clerk quan trọng:**
| Hook | Nơi sử dụng | Chức năng |
|------|-------------|-----------|
| `useUser()` | AuthContext, CartContext, DineInContext, useRoleBasedHome | Lấy thông tin user đang đăng nhập, trạng thái `isSignedIn`, `isLoaded` |
| `useClerk()` | AuthContext | Gọi `signOut()`, `openSignIn()`, `openSignUp()` |

**Các component Clerk dùng trong Router:**
| Component | Chức năng |
|-----------|-----------|
| `<SignedIn>` | Chỉ render nội dung khi đã đăng nhập |
| `<SignedOut>` | Chỉ render khi chưa đăng nhập |
| `<RedirectToSignIn>` | Tự động chuyển hướng đến trang đăng nhập |

### 2.2. AuthContext — Context xác thực tùy chỉnh

**File:** `src/context/AuthContext.jsx`

```jsx
const AuthContext = createContext(null);
export const AuthProvider = ({ children }) => {
    const { user, isLoaded, isSignedIn } = useUser();
    const { signOut, openSignIn, openSignUp } = useClerk();
    // Wrapper API cho toàn ứng dụng
};
export const useAuth = () => useContext(AuthContext);
```

**Mục đích:** Bọc Clerk thành một lớp trừu tượng thống nhất cho toàn ứng dụng — các component không cần import Clerk trực tiếp mà chỉ cần `useAuth()`.

**Giá trị cung cấp qua context:**
- `user` — đối tượng người dùng Clerk
- `loading` — trạng thái đang tải (`!isLoaded`)
- `isAuthenticated` — đã đăng nhập hay chưa
- `login()`, `logout()`, `register()` — các hàm tiện ích

### 2.3. Custom Hook: useRoleBasedHome

**File:** `src/Hooks/useRoleBasedHome.js`

```js
export const useRoleBasedHome = () => {
    const { isSignedIn, user } = useUser();
    const role = user?.publicMetadata?.role?.toLowerCase();
    if (!isSignedIn) return "/";
    if (role === 'staff') return "/staff";
    return "/";
};
```

**Mục đích:** Điều hướng trang chủ dựa theo vai trò, tránh hard-code URL trong nhiều component.

---

## 3. ĐỊNH TUYẾN (ROUTING) — React Router DOM

**Thư viện:** `react-router-dom` ^7.11.0

**File:** `src/router/AppRouter.jsx`

**Cơ chế:**
- `BrowserRouter` bọc toàn bộ hệ thống route.
- Route được chia thành **3 nhóm** để tách biệt giao diện:

### 3.1. Route quản lý nội bộ (không có Navbar/Footer khách hàng)
| Path | Component | Vai trò |
|------|-----------|---------|
| `/admin/*` | `Admin` | Quản trị hệ thống |
| `/receptionist/*` | `Receptionist` | Lễ tân |
| `/chef/*` | `Chef` | Đầu bếp |
| `/shipper/*` | `Shipper` | Giao hàng |
| `/waiter/*` | `Waiter` | Phục vụ bàn |
| `/payment/*` | `Payment` | Màn hình thanh toán |
| `/verify-checkin/:id` | `CheckInVerifyPage` | Xác nhận chấm công |

### 3.2. Route công khai (có Navbar + Footer)
| Path | Component | Bảo vệ đăng nhập |
|------|-----------|-----------------|
| `/` | `Home` | Không |
| `/menu/*` | `MenuPage` | Không |
| `/cart` | `ShoppingCart` | Có (SignedIn) |
| `/checkout` | `CheckoutPage` | Có |
| `/order/checkout` | `CheckOut` | Có |
| `/order/confirmation/:orderId` | `OrderConfirmation` | Có |
| `/order/success/:orderId` | `OrderSuccessfull` | Có |
| `/profile` | `UserProfile` | Có |
| `/invoice` | `InvoicePage` | Có |

### 3.3. Bảo vệ Route bằng Clerk
```jsx
<Route path="/cart" element={
    <>
        <SignedIn><ShoppingCart /></SignedIn>
        <SignedOut><RedirectToSignIn /></SignedOut>
    </>
} />
```

---

## 4. QUẢN LÝ TRẠNG THÁI TOÀN CỤC (GLOBAL STATE — CONTEXT API)

### 4.1. Kiến trúc Context Provider

Toàn bộ context được lồng nhau trong `App.jsx` theo thứ tự:

```
ClerkProvider
  └── ThemeProvider
        └── AuthProvider
              └── CartProvider
                    └── DineInProvider
                          └── AppRouter
```

---

### 4.2. ThemeContext — Quản lý giao diện sáng/tối

**File:** `src/context/ThemeContext.jsx`

**Hooks React sử dụng:** `createContext`, `useContext`, `useState`, `useEffect`, `useCallback`

**Chức năng:**
- Lưu theme (`dark`/`light`) vào `localStorage`.
- Khi khởi tạo: ưu tiên lấy từ `localStorage`, nếu không có thì đọc `window.matchMedia('prefers-color-scheme: dark')` → theo cài đặt hệ điều hành.
- Hỗ trợ **Auto Mode**: tự động chuyển theme theo khung giờ cài sẵn (VD: 18:00–06:00 bật dark mode). Dùng `setInterval` mỗi 60 giây để kiểm tra.
- Khi theme thay đổi → thêm/xóa class `dark` trên `document.documentElement` (tương thích Tailwind CSS dark mode).

**API cung cấp:**
- `isDark` — boolean
- `toggleTheme()` — bật/tắt thủ công
- `isAutoMode`, `autoTimeRange`
- `updateThemeSettings(isDark, isAuto, timeRange)`

**Custom hook:** `useTheme()`

---

### 4.3. CartContext — Quản lý giỏ hàng

**File:** `src/context/CartContext.jsx`

**Hooks React sử dụng:** `createContext`, `useContext`, `useState`, `useEffect`, `useCallback`

**Chức năng:**
- Đồng bộ giỏ hàng từ backend khi user đăng nhập (qua `cartAPI`).
- Khi user đăng xuất → reset toàn bộ giỏ hàng về rỗng.
- Áp dụng **Optimistic Update**: cập nhật UI ngay lập tức khi user thay đổi số lượng/xóa món, sau đó mới gọi API. Nếu API lỗi → rollback về trạng thái cũ.

**State quản lý:**
| State | Kiểu | Ý nghĩa |
|-------|------|---------|
| `items` | Array | Danh sách món trong giỏ |
| `subtotal` | Number | Tổng tiền |
| `totalItems` | Number | Tổng số lượng |
| `loading` | Boolean | Đang xử lý API |
| `cartLoaded` | Boolean | Đã tải xong lần đầu |

**Các hàm cung cấp:** `addItem()`, `updateQuantity()`, `removeItem()`, `clearCart()`, `loadCart()`, `getUserId()`, `getUserName()`

**Custom hook:** `useCart()`

---

### 4.4. DineInContext — Quản lý phiên ăn tại bàn (Dine-in)

**File:** `src/context/DineInContext.jsx`

**Hooks React sử dụng:** `createContext`, `useContext`, `useState`, `useEffect`

**Chức năng:**
- Lưu thông tin bàn đang kết nối (`activeDineInTable`) và mã đơn hàng dine-in (`activeDineInOrderId`) vào cả **state** và **localStorage** (duy trì giữa các lần tải trang).
- Khi khởi tạo: đọc từ `localStorage` (lazy initialization trong `useState`).
- Khi user đăng nhập: tự động kiểm tra hệ thống xem user có đang có phiên dine-in nào đang active không.
- Khi user đăng xuất: xóa toàn bộ thông tin dine-in.

**Luồng kết nối bàn:**
```
Khách quét QR → TableScanner → connectTable(tableId, qrToken) 
    → tableAPI.connectTable() → Kafka → Order Service tạo DINE_IN Order
    → setActiveDineInTable() + localStorage
```

**API cung cấp:** `activeDineInTable`, `activeDineInOrderId`, `connectTable()`, `clearDineInSession()`, `refreshDineIn()`

**Custom hook:** `useDineIn()`

---

## 5. GIAO TIẾP VỚI BACKEND (SERVICES / API LAYER)

**Thư viện:** `axios` ^1.13.2

**Kiến trúc:** Mỗi service tạo một **axios instance riêng** (`axios.create()`) với `baseURL` trỏ vào API Gateway.

### 5.1. Cấu hình chung cho mọi Axios Instance

```js
const axiosInstance = axios.create({
    baseURL: 'http://localhost:8080/api/...',
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});
```

**Interceptors — Xử lý tự động:**
- **Request Interceptor:** Tự động đọc `localStorage.getItem('token')` và gắn vào header `Authorization: Bearer <token>` mỗi request.
- **Response Interceptor:** Nếu nhận lỗi `401 Unauthorized` → tự động xóa token khỏi localStorage.

### 5.2. Danh sách Services

| File | Service | Endpoint gốc | Chức năng chính |
|------|---------|-------------|----------------|
| `authAPI.jsx` | Auth Service | `/api/auth` | Đăng ký, đăng nhập, quản lý JWT token |
| `menuAPI.jsx` | Menu Service | `/api/menu` | Lấy danh sách món ăn, danh mục |
| `orderAPI.jsx` | Order Service | `/api/orders` | Giỏ hàng (Cart), tạo đơn, cập nhật trạng thái đơn |
| `tableAPI.jsx` | Table Service | `/api/tables` | Quản lý bàn, khu vực, loại bàn, kết nối QR |
| `paymentAPI.jsx` | Payment Service | `/api/payments` | Tạo thanh toán, callback VNPay |
| `shippingAPI.jsx` | Shipping Service | `/api/shipping` | Quản lý giao hàng, vị trí shipper |
| `hrAPI.jsx` | HR Service | `/api/hr` | Nhân sự, chấm công |
| `chatbotAPI.jsx` | Chatbot Service | `/api/chatbot` | Chatbot AI hỗ trợ khách hàng |
| `chatsocketAPI.jsx` | Chat Service | `/api/chatsocket` | Chat realtime giữa khách và lễ tân |

### 5.3. orderAPI — Workflow đơn hàng chi tiết

**Cart endpoints:** `getCart`, `addToCart`, `updateCartItem`, `removeFromCart`, `clearCart`

**Order lifecycle (luồng trạng thái):**
```
PENDING_RECEPTION → CONFIRMED_BY_RECEPTION → OPENING
    → (Gọi món nhiều round) → PAYMENT_WAITING → PAID → CLOSED
```

**Hàm API theo vai trò:**
- `confirmByReception()` — Lễ tân xác nhận đơn online
- `confirmRoundByServer()` — Phục vụ xác nhận lượt gọi món
- `updateRoundStatus()` — Bếp (CONFIRMED→COOKING→READY), Phục vụ (READY→SERVING→COMPLETED)
- `requestPayment()` — Phục vụ yêu cầu thanh toán tại bàn
- `closeOrder()` — Đóng đơn sau thanh toán

### 5.4. paymentAPI — Tích hợp VNPay

- `createPayment()` — Tạo giao dịch thanh toán (Cash / VNPay / QR)
- `vnpayCallback()` — Nhận kết quả trả về từ VNPay (query params: `vnp_TxnRef`, `vnp_ResponseCode`)
- `getPaymentByOrderId()` — Tra cứu thanh toán theo đơn hàng

---

## 6. GIAO TIẾP REALTIME — WEBSOCKET VÀ STOMP

**Thư viện:** `sockjs-client` ^1.6.1, `stompjs` ^2.3.3

**File:** `src/services/chatsocketAPI.jsx`

### 6.1. Kiến trúc kết nối

```
Browser 
  → SockJS (HTTP Polling fallback) 
  → STOMP over WebSocket 
  → API Gateway ws://localhost:8080/ws 
  → Chat Service
```

### 6.2. WebSocketManager

```js
connect(onConnected, onError)  // Khởi tạo SockJS + Stomp.over()
subscribe(topic, callback)     // Subscribe topic STOMP
send(destination, payload)     // Gửi tin nhắn qua /app/...
disconnect()                   // Hủy subscriptions + đóng kết nối
```

### 6.3. Các Topics & Destinations

| Loại | Địa chỉ | Mô tả |
|------|---------|-------|
| **Subscribe** | `/topic/user/{userId}/conversation` | Nhận thông báo có cuộc trò chuyện mới được gán |
| **Subscribe** | `/topic/conversation/{conversationId}` | Nhận tin nhắn realtime trong cuộc trò chuyện |
| **Send** | `/app/chat.addUser` | Đăng ký user vào hệ thống chat |
| **Send** | `/app/chat.sendMessage/{conversationId}` | Gửi tin nhắn |

### 6.4. Dữ liệu biến đổi (Data Transform)

- `transformMessage()` — Chuyển message từ backend sang format hiển thị (xử lý timezone Việt Nam `Asia/Ho_Chi_Minh`)
- `transformConversation()` — Chuyển conversation từ backend, map status → tiếng Việt
- `generateAvatarUrl()` — Tạo URL avatar tự động từ tên người dùng (dùng ui-avatars.com)

---

## 7. GIAO DIỆN VÀ STYLING

### 7.1. Tailwind CSS

**Thư viện:** `tailwindcss` ^3.4.19, `postcss` ^8.5.6, `autoprefixer` ^10.4.23  
**File cấu hình:** `tailwind.config.js`, `postcss.config.js`

**Cách dùng:**
- Utility-first CSS framework — viết class trực tiếp trong JSX.
- **Dark mode** theo class: `document.documentElement.classList.toggle('dark')` — kết hợp với `ThemeContext`.
- Output CSS build ra `output.css`.

### 7.2. Font Chữ

**Thư viện:** `@fontsource/outfit` ^5.2.8  
Font **Outfit** — Sans-serif hiện đại, nhập vào `src/index.css`.

### 7.3. Icon Libraries

| Thư viện | Phiên bản | Cách dùng |
|----------|-----------|-----------|
| `lucide-react` | ^0.562.0 | Icon dạng SVG, dùng nhiều trong UI component |
| `react-icons` | ^5.5.0 | Bộ icon tổng hợp (Font Awesome, Material...) |

### 7.4. Animation — Framer Motion

**Thư viện:** `framer-motion` ^12.23.27  
Dùng để tạo animation mượt cho các component: fade in/out, slide, transition giữa các trang.

---

## 8. CÁC TÍNH NĂNG VÀ THƯ VIỆN ĐẶC THÙ

### 8.1. Biểu đồ thống kê (Charts)

| Thư viện | Phiên bản | Dùng ở |
|----------|-----------|--------|
| `chart.js` | ^4.5.1 | Thư viện vẽ biểu đồ gốc |
| `react-chartjs-2` | ^5.3.1 | Wrapper React của Chart.js |
| `recharts` | ^3.6.0 | Biểu đồ React-native thay thế (API dễ dùng hơn) |

**Dùng trong:** Dashboard Admin — doanh thu, thống kê đơn hàng, hiệu suất nhân viên.

### 8.2. Lịch / Lịch làm việc — FullCalendar

**Thư viện:**
- `@fullcalendar/react` ^6.1.20
- `@fullcalendar/daygrid` ^6.1.20 — lịch theo ngày/tháng
- `@fullcalendar/timegrid` ^6.1.20 — lịch theo giờ trong ngày
- `@fullcalendar/interaction` ^6.1.20 — tương tác click, drag

**Dùng trong:** Quản lý lịch làm việc nhân sự (HR), lịch đặt bàn.

### 8.3. Bản đồ — Leaflet

**Thư viện:** `leaflet` ^1.9.4, `react-leaflet` ^5.0.0

**Dùng trong:** Tính năng giao hàng — hiển thị vị trí giao hàng, theo dõi shipper trên bản đồ.

### 8.4. Mã QR — Tạo và Quét

**Tạo QR code:**
- `qrcode.react` ^4.2.0 — Component React tạo QR code dạng SVG/Canvas

**Quét QR code:**
- `html5-qrcode` ^2.3.8 — Dùng camera thiết bị để quét QR

**Luồng QR bàn ăn:**
```
Admin tạo bàn → Backend sinh qrCodeToken 
  → Frontend render <QRCodeSVG value={tableId|token} /> 
  → In QR dán tại bàn
  → Khách dùng camera quét → html5-qrcode decode 
  → Gọi tableAPI.connectTable() → Kết nối phiên Dine-in
```

### 8.5. Xuất Excel — XLSX

**Thư viện:** `xlsx` ^0.18.5  
**Dùng trong:** Xuất báo cáo doanh thu, danh sách đơn hàng, dữ liệu nhân sự ra file `.xlsx`.

### 8.6. Hộp thoại thông báo — SweetAlert2

**Thư viện:** `sweetalert2` ^11.26.22  
Thay thế `alert()`, `confirm()` mặc định của trình duyệt bằng popup đẹp hơn, có animation.  
Dùng để: thông báo thành công đặt hàng, xác nhận xóa, cảnh báo lỗi...

---

## 9. REACT HOOKS SỬ DỤNG

### 9.1. Hooks tích hợp sẵn (Built-in Hooks)

| Hook | Nơi sử dụng | Mục đích |
|------|-------------|---------|
| `useState` | Tất cả context, pages | Quản lý state cục bộ |
| `useEffect` | CartContext, ThemeContext, DineInContext, nhiều pages | Side effects: fetch data, subscribe event, cleanup |
| `useContext` | Tất cả context | Tiêu thụ giá trị từ Provider |
| `useCallback` | CartContext, ThemeContext | Memoize hàm, tránh re-render không cần thiết |
| `createContext` | 4 context files | Tạo context object |
| `useRef` | Components (QR scanner, form...) | Tham chiếu DOM element |
| `useMemo` | Components tính toán nặng | Memoize giá trị tính toán |
| `useReducer` | (Một số page phức tạp) | Quản lý state phức tạp |

### 9.2. Hooks từ thư viện

| Hook | Thư viện | Mục đích |
|------|----------|---------|
| `useUser()` | `@clerk/clerk-react` | Lấy thông tin user đăng nhập |
| `useClerk()` | `@clerk/clerk-react` | Truy cập Clerk instance (signOut, openSignIn...) |
| `useNavigate()` | `react-router-dom` | Điều hướng trang bằng code |
| `useParams()` | `react-router-dom` | Lấy params từ URL (`:id`, `:orderId`...) |
| `useLocation()` | `react-router-dom` | Lấy thông tin URL hiện tại |
| `useSearchParams()` | `react-router-dom` | Đọc query string URL |

### 9.3. Custom Hooks (tự xây dựng)

| Hook | File | Mục đích |
|------|------|---------|
| `useAuth()` | `context/AuthContext.jsx` | Truy cập thông tin xác thực |
| `useCart()` | `context/CartContext.jsx` | Thao tác giỏ hàng |
| `useDineIn()` | `context/DineInContext.jsx` | Quản lý phiên dine-in |
| `useTheme()` | `context/ThemeContext.jsx` | Đọc/thay đổi theme |
| `useRoleBasedHome()` | `Hooks/useRoleBasedHome.js` | Điều hướng theo vai trò |

---

## 10. CẤU TRÚC THƯ MỤC DỰ ÁN

```
src/
├── App.jsx                  # Root component — bọc tất cả Provider
├── main.jsx                 # Entry point — ReactDOM.createRoot()
├── index.css                # Global CSS (import font Outfit)
│
├── context/                 # Global State Management
│   ├── AuthContext.jsx      # Xác thực (bọc Clerk)
│   ├── CartContext.jsx      # Giỏ hàng
│   ├── DineInContext.jsx    # Phiên ăn tại bàn
│   └── ThemeContext.jsx     # Dark/Light mode
│
├── Hooks/                   # Custom Hooks tái sử dụng
│   └── useRoleBasedHome.js  # Điều hướng theo role
│
├── router/
│   └── AppRouter.jsx        # Định nghĩa toàn bộ routes
│
├── services/                # API Layer — giao tiếp backend
│   ├── authAPI.jsx          # Auth Service
│   ├── menuAPI.jsx          # Menu Service
│   ├── orderAPI.jsx         # Order + Cart Service
│   ├── tableAPI.jsx         # Table Service
│   ├── paymentAPI.jsx       # Payment Service (VNPay)
│   ├── shippingAPI.jsx      # Shipping Service
│   ├── hrAPI.jsx            # HR/Nhân sự Service
│   ├── chatbotAPI.jsx       # Chatbot AI
│   └── chatsocketAPI.jsx    # Chat Realtime (WebSocket/STOMP)
│
├── pages/                   # Trang khách hàng
│   ├── Home.jsx
│   ├── MenuPage.jsx
│   ├── ShoppingCart.jsx
│   ├── CheckoutPage.jsx
│   ├── InvoicePage.jsx
│   ├── UserProfile.jsx
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── WalletTestPage.jsx
│   └── OrderOnline/        # Luồng đặt hàng online
│
└── components/              # UI Components tái sử dụng
    ├── layout/              # Navbar, Footer, FloatingChatButtons
    ├── roles/               # Dashboard theo vai trò
    │   ├── Admin/           # Quản trị hệ thống
    │   ├── Receptionist/    # Lễ tân
    │   ├── Chef/            # Bếp
    │   ├── Shipper/         # Giao hàng
    │   └── Waiter/          # Phục vụ bàn
    ├── shop/                # Components mua sắm (payment, menu...)
    └── connectTable/        # QR Scanner kết nối bàn
```

---

## 11. TỔNG HỢP KIẾN TRÚC HỆ THỐNG FRONTEND

```
┌─────────────────────────────────────────────────┐
│                 BROWSER (React App)              │
│                                                 │
│  ┌─────────────┐    ┌──────────────────────┐   │
│  │   Context   │    │       Pages /        │   │
│  │  (Global    │◄──►│     Components       │   │
│  │   State)    │    │   (UI Rendering)     │   │
│  └──────┬──────┘    └──────────┬───────────┘   │
│         │                      │               │
│  ┌──────▼──────────────────────▼───────────┐   │
│  │              Services (API Layer)        │   │
│  │    axios instances + WebSocket/STOMP    │   │
│  └──────────────────────┬──────────────────┘   │
└─────────────────────────┼───────────────────────┘
                          │ HTTP/WebSocket
                          ▼
              ┌───────────────────────┐
              │     API Gateway       │
              │   localhost:8080      │
              └──────────┬────────────┘
                         │
          ┌──────────────┼──────────────┐
          ▼              ▼              ▼
    Auth Service   Order Service  Table Service
    Menu Service  Payment Service Chat Service
    HR Service   Shipping Service  ...
```

---

## 12. CÁC KHÁI NIỆM KỸ THUẬT CẦN GIẢI THÍCH TRONG BÁO CÁO

1. **Component-based Architecture** — React xây dựng UI từ các component độc lập, tái sử dụng được.
2. **Context API** — Giải pháp quản lý state toàn cục không cần thư viện ngoài (Redux), phù hợp cho ứng dụng vừa.
3. **React Hooks** — Từ React 16.8+, hooks cho phép dùng state và lifecycle trong functional components.
4. **Optimistic Update** — Cập nhật UI ngay lập tức trước khi API phản hồi, rollback khi lỗi → UX mượt hơn (áp dụng trong CartContext).
5. **Axios Interceptors** — Xử lý tập trung: gắn token, bắt lỗi 401, tránh lặp code trong từng API call.
6. **WebSocket + STOMP + SockJS** — Giao tiếp realtime hai chiều giữa client/server theo giao thức publish/subscribe.
7. **Role-based Access Control (RBAC)** — Phân quyền theo vai trò, bảo vệ route, ẩn/hiện tính năng theo `publicMetadata.role` từ Clerk.
8. **Lazy State Initialization** — `useState(() => localStorage.getItem(...))` — đọc localStorage một lần duy nhất khi component mount, tối ưu hiệu năng.
9. **SPA (Single Page Application)** — Toàn bộ điều hướng diễn ra phía client, không reload trang — React Router DOM.
10. **Code Splitting theo vai trò** — Mỗi vai trò (Admin/Receptionist/Chef...) có module riêng, giảm bundle size tải lần đầu.
