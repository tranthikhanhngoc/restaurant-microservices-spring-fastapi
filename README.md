# 🍽️ Hệ Thống Quản Lý Nhà Hàng Thông Minh (Smart Restaurant Management)

Dự án là một hệ sinh thái quản lý nhà hàng hiện đại, được xây dựng trên kiến trúc **Microservices** mạnh mẽ, tích hợp **AI Chatbot** thông minh và hệ thống xử lý dữ liệu thời gian thực.

---

## 🚀 Giới thiệu
Hệ thống cung cấp giải pháp toàn diện cho việc vận hành nhà hàng, từ khâu đặt bàn, gọi món, thanh toán cho đến quản lý nhân sự và báo cáo doanh thu. Điểm nhấn của dự án là khả năng tích hợp **AI (RAG Pipeline)** để hỗ trợ người dùng tra cứu thông tin và tối ưu hóa quy trình vận hành tự động.

## 🛠️ Công nghệ & Kiến trúc

### 🧬 Kiến trúc hệ thống
*   **Microservices Architecture**: Các dịch vụ được module hóa độc lập, giúp hệ thống linh hoạt và dễ dàng mở rộng.
*   **Event-Driven Design**: Sử dụng **Apache Kafka** làm xương sống để truyền tin và đồng bộ hóa trạng thái giữa các service (Order, Payment, Shipping...).
*   **API Gateway**: Điểm đầu vào duy nhất cho mọi yêu cầu từ Client, xử lý routing và bảo mật.
*   **Service Discovery**: Sử dụng **Netflix Eureka** để quản lý và định danh các instance của microservices.

### 💻 Stack công nghệ
*   **Backend**: 
    *   Java 17, Spring Boot 3, Spring Cloud (Gateway, Eureka).
    *   Python (FastAPI) chuyên dụng cho dịch vụ AI Chatbot.
*   **Frontend**: 
    *   React 19, Vite, Tailwind CSS.
    *   **Framer Motion**: Tạo hiệu ứng UI/UX mượt mà, cao cấp.
    *   **Recharts/Chart.js**: Trực quan hóa dữ liệu báo cáo.
*   **Lưu trữ & Caching**:
    *   **MongoDB Atlas**: Cơ sở dữ liệu NoSQL linh hoạt.
    *   **Redis**: Quản lý Session, Giỏ hàng tạm thời và tối ưu hóa tốc độ truy xuất.
    *   **Cloudinary**: Quản lý và lưu trữ tài nguyên hình ảnh.
*   **Tích hợp bên thứ ba**:
    *   **Clerk**: Hệ thống xác thực và quản lý người dùng (AuthN/AuthZ).
    *   **OpenAI GPT-4**: Cung cấp trí tuệ cho Chatbot.
    *   **VNPay & Sepay**: Cổng thanh toán trực tuyến và quét mã QR chuyển khoản.

---

## ✨ Tính năng nổi bật

### 🤖 Trợ lý ảo AI thông minh
*   **RAG (Retrieval-Augmented Generation)**: Chatbot có khả năng "đọc" menu và quy định nhà hàng để tư vấn chính xác.
*   **Tương tác thời gian thực**: Hỗ trợ khách hàng kiểm tra trạng thái đơn hàng hoặc đặt bàn trực tiếp qua hội thoại.
*   **Entity Extraction**: Tự động nhận diện ý định và trích xuất thông tin từ ngôn ngữ tự nhiên.

### 🏢 Hệ thống quản lý đa vai trò (Staff Dashboard)
*   **Admin**: Quản trị tổng thể, cấu hình hệ thống và xem báo cáo tài chính chuyên sâu.
*   **Receptionist (Lễ tân)**: Quản lý sơ đồ bàn trực quan, đặt lịch và đón khách.
*   **Chef (Bếp)**: Theo dõi danh sách món cần chế biến theo thời gian thực (Real-time Order Processing).
*   **Waiter (Phục vụ)**: Gọi món nhanh tại bàn qua thiết bị di động, theo dõi tiến độ bếp.
*   **Shipper**: Tiếp nhận đơn hàng online và cập nhật trạng thái giao hàng.

### 💳 Trải nghiệm khách hàng tối ưu
*   Giao diện hiện đại, responsive hoàn toàn trên mọi thiết bị.
*   Hệ thống thông báo đẩy (Real-time Notifications) cho mọi thay đổi trạng thái đơn hàng.
*   Đánh giá món ăn, xem tin tức khuyến mãi và quản lý lịch sử giao dịch.

## ⚙️ Hướng dẫn cài đặt & Chạy dự án

### 1. Yêu cầu hệ thống
*   **Docker & Docker Desktop** (Khuyên dùng).
*   **Java 17+** & **Node.js 18+**.
*   Các tài khoản API: Clerk, OpenAI, Cloudinary, MongoDB Atlas.

### 2. Cấu hình Biến môi trường
Copy file mẫu và điền thông tin các API Key của bạn:
```bash
# Tại thư mục backend/
cp .env.example .env
```

### 3. Khởi động với Docker
Sử dụng Docker Compose để khởi chạy toàn bộ hạ tầng (Database, Kafka, Redis) và các Microservices:
```bash
# Build và chạy hệ thống ngầm
docker compose up -d --build

# Nếu muốn xóa dữ liệu cũ và khởi động lại sạch sẽ
docker compose down -v
docker compose up -d --build
```
*Truy cập Eureka Dashboard tại:* `http://localhost:8762` để kiểm tra trạng thái các service.

### 4. Chạy Frontend (Development Mode)
```bash
cd frontend/webapp
npm install
npm run dev
```

---

## 🛠️ Hướng dẫn Debug cho Developer

Nếu bước build Docker bị lỗi tại Maven (do xung đột code Java):

1.  **Xác định service lỗi**: Xem log Docker để tìm service gây lỗi (ví dụ: `order-service`).
2.  **Build thủ công để xem lỗi chi tiết**:
    ```bash
    cd backend/[tên-service]
    .\mvnw.cmd clean package -DskipTests  # Windows
    ./mvnw clean package -DskipTests      # Mac/Linux
    ```
3.  **Sửa lỗi**: Tìm dòng `[ERROR]` và sửa code tương ứng.
4.  **Cập nhật hệ thống**: Quay lại thư mục gốc và chạy lại lệnh Docker Compose.

---
*Dự án phục vụ cho Đề tài Luận văn tốt nghiệp - Chuyên ngành Mạng máy tính.*
