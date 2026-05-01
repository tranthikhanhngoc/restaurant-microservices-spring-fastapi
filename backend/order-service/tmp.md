# Order Service Implementation Walkthrough

## Summary

Successfully implemented **Order Service** for the restaurant management system with comprehensive support for three order flows:

1. **Delivery** - Online ordering with personal cart and GPS tracking
2. **Dine-in QR** - Shared cart with Table Host model and PIN verification
3. **Staff Assist** - Staff-assisted ordering for walk-in customers

---

## Project Structure

```
order-service/
├── src/main/java/com/example/order_service/
│   ├── OrderServiceApplication.java
│   ├── config/
│   │   ├── CorsConfig.java
│   │   ├── MongoConfig.java
│   │   ├── RedisConfig.java
│   │   ├── SwaggerConfig.java
│   │   ├── WebClientConfig.java
│   │   └── WebSocketConfig.java
│   ├── controller/
│   │   ├── CartController.java
│   │   ├── OrderController.java
│   │   └── TableSessionController.java
│   ├── dto/
│   │   ├── request/
│   │   │   ├── AddToCartRequest.java
│   │   │   ├── CommitOrderRequest.java
│   │   │   ├── CreateStaffOrderRequest.java
│   │   │   ├── CreateTableSessionRequest.java
│   │   │   ├── DeliveryInfoRequest.java
│   │   │   ├── JoinTableSessionRequest.java
│   │   │   ├── UpdateCartItemRequest.java
│   │   │   └── UpdateOrderStatusRequest.java
│   │   └── response/
│   │       ├── ApiResponse.java
│   │       ├── CartItemResponse.java
│   │       ├── CartResponse.java
│   │       ├── DeliveryInfoResponse.java
│   │       ├── OrderItemResponse.java
│   │       ├── OrderResponse.java
│   │       └── TableSessionResponse.java
│   ├── entity/
│   │   ├── DeliveryInfo.java
│   │   ├── Order.java
│   │   ├── OrderItem.java
│   │   └── enums/
│   │       ├── CartType.java
│   │       ├── OrderStatus.java
│   │       └── OrderType.java
│   ├── exception/
│   │   ├── BadRequestException.java
│   │   ├── ForbiddenException.java
│   │   ├── GlobalExceptionHandler.java
│   │   └── ResourceNotFoundException.java
│   ├── model/
│   │   ├── Cart.java
│   │   ├── CartItem.java
│   │   └── TableSession.java
│   ├── repository/
│   │   └── OrderRepository.java
│   └── service/
│       ├── CartService.java
│       ├── MenuClientService.java
│       ├── OrderService.java
│       └── TableSessionService.java
├── src/main/resources/
│   ├── application.properties
│   └── application-docker.properties
├── Dockerfile
└── pom.xml
```

---

## Key Features Implemented

### 1. Table Host Model with PIN

````carousel
```mermaid
sequenceDiagram
    participant H as Host
    participant OS as Order Service
    participant M as Member

    H->>OS: Create Session (QR Scan)
    OS-->>H: PIN: 1234
    M->>OS: Join with PIN
    OS-->>M: Joined (no PIN visible)
    H->>OS: Commit Order
    OS-->>OS: Create Order (PENDING_CONFIRM)
```
<!-- slide -->
| Role | Capabilities |
|------|-------------|
| **Host** | View PIN, Add items, Commit order, Transfer host |
| **Member** | Add items, View shared cart |
| **Staff** | Close session, Auto-accept orders |
````

### 2. Three Order Flows

| Flow | Description | Initial Status |
|------|-------------|----------------|
| **Delivery** | Personal cart → Commit → PENDING | `PENDING` (awaiting payment) |
| **Dine-in** | Shared cart → Host commits → Staff confirms | `PENDING_CONFIRM` |
| **Staff Assist** | Staff creates order directly | `ACCEPTED` (auto-approved) |

### 3. Real-time WebSocket Integration

- **Cart Updates**: `/topic/cart/{tableId}` - Broadcasts when any member modifies the shared cart
- **Order Updates**: `/topic/orders/{tableId}` - Notifies when order status changes

### 4. Geofencing Validation

- Default radius: 50 meters from restaurant location
- Configurable via `restaurant.geofencing.radius` property
- Can be disabled with `restaurant.geofencing.enabled=false`

---

## API Endpoints

### Table Session APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders/sessions` | Create session (become Host) |
| POST | `/api/orders/sessions/{tableId}/join` | Join with PIN |
| GET | `/api/orders/sessions/{tableId}` | Get session info |
| DELETE | `/api/orders/sessions/{tableId}` | Close session |
| POST | `/api/orders/sessions/{tableId}/transfer-host` | Transfer Host privileges |

### Cart APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/orders/cart` | Get personal cart |
| POST | `/api/orders/cart/items` | Add to personal cart |
| PUT | `/api/orders/cart/items` | Update quantity |
| DELETE | `/api/orders/cart/items/{id}` | Remove item |
| GET | `/api/orders/cart/table/{tableId}` | Get shared cart |
| POST | `/api/orders/cart/table/{tableId}/items` | Add to shared cart |

### Order APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders` | Commit order from cart |
| POST | `/api/orders/staff` | Staff-assisted order |
| GET | `/api/orders/{id}` | Get order by ID |
| PUT | `/api/orders/{id}/confirm` | Staff confirms order |
| PUT | `/api/orders/{id}/status` | Update status |
| DELETE | `/api/orders/{id}` | Cancel order |
| GET | `/api/orders/kitchen` | Kitchen display orders |
| GET | `/api/orders/pending-confirm` | Orders awaiting staff confirmation |

---

## Configuration

### Local Development ([application.properties](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/resources/application.properties))

```properties
server.port=8018
spring.data.mongodb.uri=mongodb+srv://...
spring.data.redis.host=localhost
spring.data.redis.port=6379
```

### Docker ([application-docker.properties](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/resources/application-docker.properties))

```properties
spring.data.mongodb.uri=mongodb://mongodb:27017/service_orderdb
spring.data.redis.host=redis
eureka.client.service-url.defaultZone=http://discovery-server:8761/eureka/
```

---

## Testing Instructions

### 1. Start Redis (Required)

```bash
docker run -d --name redis -p 6379:6379 redis
```

### 2. Start the Service

```bash
cd backend/order-service
./mvnw spring-boot:run
```

### 3. Access Swagger UI

Open: [http://localhost:8018/swagger-ui.html](http://localhost:8018/swagger-ui.html)

### 4. Test Flows

**Create Table Session:**
```bash
curl -X POST http://localhost:8018/api/orders/sessions \
  -H "Content-Type: application/json" \
  -d '{"tableId": "A1", "userId": "user123", "userName": "Ngọc"}'
```

**Add Item to Shared Cart:**
```bash
curl -X POST http://localhost:8018/api/orders/cart/table/A1/items?userId=user123 \
  -H "Content-Type: application/json" \
  -d '{"menuItemId": "item1", "quantity": 2, "userName": "Ngọc"}'
```

**Commit Order:**
```bash
curl -X POST http://localhost:8018/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderType": "DINE_IN",
    "tableId": "A1",
    "customerId": "user123",
    "customerName": "Ngọc"
  }'
```

---

## Build Verification

✅ **Compilation**: Successful (`mvnw clean compile`)

---

## Files Created

| Category | Count | Key Files |
|----------|-------|-----------|
| Entities | 6 | [Order.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/entity/Order.java), [OrderItem.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/entity/OrderItem.java) |
| Models (Redis) | 3 | [TableSession.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/model/TableSession.java), [Cart.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/model/Cart.java) |
| DTOs | 15 | Request & Response records |
| Services | 4 | [OrderService.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/service/OrderService.java), [CartService.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/service/CartService.java), [TableSessionService.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/service/TableSessionService.java) |
| Controllers | 3 | [OrderController.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/controller/OrderController.java), [CartController.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/controller/CartController.java), [TableSessionController.java](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/java/com/example/order_service/controller/TableSessionController.java) |
| Configs | 6 | Redis, WebSocket, Swagger, CORS, MongoDB, WebClient |
| Docker | 2 | [Dockerfile](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/Dockerfile), [application-docker.properties](file:///d:/DaiHoc/LuanVanMangMayTinh/lv/backend/order-service/src/main/resources/application-docker.properties) |

---

## Next Steps

1. **Integrate with API Gateway** - Add route for `/api/orders/**` → `order-service:8018`
2. **Add to docker-compose.yml** - Include order-service and Redis containers
3. **Connect Frontend** - Implement QR scanning and cart UI components
4. **Add Payment Integration** - Connect with Payment Service for order completion
