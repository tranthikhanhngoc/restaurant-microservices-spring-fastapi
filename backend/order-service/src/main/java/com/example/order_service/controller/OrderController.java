package com.example.order_service.controller;

import com.example.order_service.dto.request.AddOrderRoundRequest;
import com.example.order_service.dto.request.ApplyCheckoutFeesRequest;
import com.example.order_service.dto.request.CommitOrderRequest;
import com.example.order_service.dto.request.CreateTakeawayOrderRequest;
import com.example.order_service.dto.request.UpdateOrderStatusRequest;
import com.example.order_service.dto.response.ApiResponse;
import com.example.order_service.dto.response.FavoriteItemDto;
import com.example.order_service.dto.response.InvoiceResponse;
import com.example.order_service.dto.response.OrderResponse;
import com.example.order_service.entity.enums.OrderStatus;
import com.example.order_service.entity.enums.OrderType;

import com.example.order_service.service.InvoiceService;
import com.example.order_service.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller quản lý Order (Cấu trúc mới)
 */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Tag(name = "Order", description = "APIs quản lý đơn hàng")
public class OrderController {

    private final OrderService orderService;
    private final InvoiceService invoiceService;

    // ===================== CREATE ORDER =====================

    @PostMapping
    @Operation(summary = "Commit đơn hàng", description = "Chuyển giỏ hàng thành đơn hàng. Hỗ trợ DELIVERY, DINE_IN, TAKEAWAY.")
    public ResponseEntity<ApiResponse<OrderResponse>> commitOrder(
            @Valid @RequestBody CommitOrderRequest request) {
        OrderResponse order = orderService.commitOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Order created successfully.", order));
    }

    @PostMapping("/{orderId}/add-round")
    @Operation(summary = "Thêm lượt gọi món (Dine-in)", description = "Thêm lượt gọi món mới vào đơn Dine-in đang mở.")
    public ResponseEntity<ApiResponse<OrderResponse>> addOrderRound(
            @PathVariable String orderId,
            @Valid @RequestBody AddOrderRoundRequest request) {
        OrderResponse order = orderService.addOrderRound(orderId, request);
        return ResponseEntity.ok(ApiResponse.success("New order round added successfully.", order));
    }

    /**
     * Lễ tân tạo đơn Takeaway trực tiếp tại quầy (POS-style).
     * Đơn sẽ có định dạng giống online nhưng source=IN_RESTAURANT và orderType=TAKEAWAY.
     * Sau bước này, lễ tân gọi API thanh toán ngay (VNPAY / SEPAY / CASH).
     *
     * POST /api/orders/takeaway/staff
     */
    @PostMapping("/takeaway/staff")
    @Operation(
            summary = "Lễ tân tạo đơn Takeaway (POS)",
            description = """
                    Tạo đơn mang đi (TAKEAWAY) trực tiếp tại quầy bởi Lễ tân.<br>
                    Đơn tự động CONFIRMED_BY_RECEPTION, không cần qua bước chờ xác nhận.<br>
                    Sau khi nhận <code>orderId</code> trả về, gọi API thanh toán (VNPAY/SEPAY/CASH) ngay.
                    """)
    public ResponseEntity<ApiResponse<OrderResponse>> createTakeawayByReceptionist(
            @Valid @RequestBody CreateTakeawayOrderRequest request) {
        OrderResponse order = orderService.createTakeawayByReceptionist(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Takeaway order created by receptionist.", order));
    }

    @PostMapping("/dine-in/pre-order")
    @Operation(summary = "Tạo đơn DINE_IN từ Pre-order (Reservations)", description = "Internal API: Được Reservation-Service gọi sang để tạo Order nếu khách check-in có món đặt trước.")
    public ResponseEntity<ApiResponse<Void>> createDineInFromPreOrder(
            @Valid @RequestBody com.example.order_service.dto.request.CreateDineInWithPreOrderRequest request) {
        orderService.createDineInWithPreOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Pre-order converted to DINE_IN successfully.", null));
    }

    // ===================== ORDER MANAGEMENT =====================

    @GetMapping("/{orderId}")
    @Operation(summary = "Lấy chi tiết đơn hàng theo ID")
    public ResponseEntity<ApiResponse<OrderResponse>> getOrderById(@PathVariable String orderId) {
        OrderResponse order = orderService.getOrderById(orderId);
        return ResponseEntity.ok(ApiResponse.success(order));
    }

    @GetMapping("/code/{orderCode}")
    @Operation(summary = "Lấy đơn hàng theo mã đơn")
    public ResponseEntity<ApiResponse<OrderResponse>> getOrderByCode(@PathVariable String orderCode) {
        OrderResponse order = orderService.getOrderByCode(orderCode);
        return ResponseEntity.ok(ApiResponse.success(order));
    }

    /** Lễ tân xác nhận đơn Online */
    @PutMapping("/{orderId}/confirm-reception")
    @Operation(summary = "Lễ tân xác nhận đơn")
    public ResponseEntity<ApiResponse<OrderResponse>> confirmByReception(
            @PathVariable String orderId,
            @RequestParam String receptionistId) {
        OrderResponse order = orderService.confirmByReception(orderId, receptionistId);
        return ResponseEntity.ok(ApiResponse.success("Order confirmed by reception.", order));
    }

    /** Phục vụ xác nhận lượt gọi món */
    @PutMapping("/{orderId}/rounds/{roundId}/confirm-server")
    @Operation(summary = "Phục vụ xác nhận lượt gọi món")
    public ResponseEntity<ApiResponse<OrderResponse>> confirmRoundByServer(
            @PathVariable String orderId,
            @PathVariable int roundId,
            @RequestParam String serverId,
            @RequestParam(required = false, defaultValue = "") String serverName) {
        OrderResponse order = orderService.confirmRoundByServer(orderId, roundId, serverId, serverName);
        return ResponseEntity.ok(ApiResponse.success("Round confirmed by server.", order));
    }

    /**
     * Cập nhật trạng thái lượt (Bếp: COOKING→READY; Phục vụ:
     * READY→SERVING→COMPLETED)
     */
    @PutMapping("/{orderId}/rounds/{roundId}/status")
    @Operation(summary = "Cập nhật trạng thái lượt")
    public ResponseEntity<ApiResponse<OrderResponse>> updateRoundStatus(
            @PathVariable String orderId,
            @PathVariable int roundId,
            @RequestParam String status,
            @RequestParam(required = false) String staffId,
            @RequestParam(required = false, defaultValue = "") String staffName) {
        OrderResponse order = orderService.updateRoundStatus(orderId, roundId, status, staffId, staffName);
        return ResponseEntity.ok(ApiResponse.success("Round status updated.", order));
    }

    /**
     * Bếp từ chối một món cụ thể trong lượt.
     * Cascade: round→CANCELLED nếu hết món; order→CANCELLED nếu không còn round
     * active.
     */
    @PutMapping("/{orderId}/rounds/{roundId}/items/cancel")
    @Operation(summary = "Bếp từ chối món", description = "Dùng @RequestParam menuItemId để tránh vấn đề dot trong path variable.")
    public ResponseEntity<ApiResponse<OrderResponse>> cancelRoundItem(
            @PathVariable String orderId,
            @PathVariable int roundId,
            @RequestParam String menuItemId,
            @RequestParam(required = false) String reason,
            @RequestParam(required = false) String staffId) {
        OrderResponse order = orderService.cancelRoundItem(orderId, roundId, menuItemId, reason, staffId);
        return ResponseEntity.ok(ApiResponse.success("Item cancelled.", order));
    }

    @PutMapping("/{orderId}/status")
    @Operation(summary = "Cập nhật trạng thái đơn hàng")
    public ResponseEntity<ApiResponse<OrderResponse>> updateOrderStatus(
            @PathVariable String orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        OrderResponse order = orderService.updateOrderStatus(orderId, request);
        return ResponseEntity.ok(ApiResponse.success("Order status updated.", order));
    }

    @PutMapping("/{orderId}/apply-checkout-fees")
    @Operation(summary = "Cập nhật Tips và VAT (Dine-in)")
    public ResponseEntity<ApiResponse<OrderResponse>> applyCheckoutFees(
            @PathVariable String orderId,
            @Valid @RequestBody ApplyCheckoutFeesRequest request) {
        OrderResponse order = orderService.applyCheckoutFees(orderId, request);
        return ResponseEntity.ok(ApiResponse.success("Checkout fees applied.", order));
    }

    @DeleteMapping("/{orderId}")
    @Operation(summary = "Hủy đơn hàng", description = "Khách hàng hủy đơn. Chỉ hủy được khi đơn chưa bắt đầu nấu (PENDING_RECEPTION hoặc CONFIRMED_BY_RECEPTION). Nếu đã thanh toán sẽ hoàn tiền vào ví.")
    public ResponseEntity<ApiResponse<OrderResponse>> cancelOrder(
            @PathVariable String orderId,
            @RequestParam(required = false, defaultValue = "Khách hàng hủy đơn") String reason,
            @RequestParam(required = false) String staffId) {
        OrderResponse order = orderService.cancelOrder(orderId, reason, staffId);
        return ResponseEntity.ok(ApiResponse.success("Order cancelled.", order));
    }

    /**
     * Khách hàng xác nhận đã nhận hàng (DELIVERED → COMPLETED)
     * PUT /api/orders/{orderId}/confirm-delivered
     */
    @PutMapping("/{orderId}/confirm-delivered")
    @Operation(summary = "Khách xác nhận đã nhận hàng", description = "Chuyển đơn từ DELIVERED → COMPLETED. Cộng điểm loyalty cho khách.")
    public ResponseEntity<ApiResponse<OrderResponse>> confirmDelivered(
            @PathVariable String orderId) {
        OrderResponse order = orderService.confirmDelivered(orderId);
        return ResponseEntity.ok(ApiResponse.success("Đã xác nhận nhận hàng thành công.", order));
    }

    @PutMapping("/{orderId}/pay")
    @Operation(summary = "Đánh dấu đã thanh toán")
    public ResponseEntity<ApiResponse<OrderResponse>> markAsPaid(
            @PathVariable String orderId,
            @RequestParam String paymentId,
            @RequestParam(required = false) String paymentMethodStr) {
        OrderResponse order = orderService.markAsPaid(orderId, paymentId, paymentMethodStr);
        return ResponseEntity.ok(ApiResponse.success("Order marked as paid.", order));
    }

    @GetMapping
    @Operation(summary = "Lấy tất cả đơn hàng (Admin/Reporting)", description = "Lọc đơn theo thời gian, trạng thái hoặc loại đơn.")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getAllOrders(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime startDate,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime endDate,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) OrderType type) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getAllOrders(startDate, endDate, status, type)));
    }

    // ===================== QUERY ENDPOINTS =====================

    @GetMapping("/customer/{customerId}")
    @Operation(summary = "Lịch sử đơn hàng của khách")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getOrdersByCustomer(
            @PathVariable String customerId) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByCustomer(customerId)));
    }

    @GetMapping("/customer/{customerId}/favorite-items")
    @Operation(summary = "Lấy danh sách món ăn yêu thích của khách hàng")
    public ResponseEntity<ApiResponse<List<FavoriteItemDto>>> getFavoriteItems(@PathVariable String customerId) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getFavoriteItems(customerId)));
    }

    @GetMapping("/check-purchased")
    @Operation(summary = "Kiểm tra khách hàng đã mua và thanh toán món ăn", description = "Trả về true nếu khách hàng đã hoàn tất thanh toán (PAID) cho ít nhất một đơn hàng chứa món ăn này.")
    public ResponseEntity<Boolean> checkPurchased(
            @RequestParam String customerId,
            @RequestParam String menuItemId) {
        boolean purchased = orderService.hasUserPurchasedItem(customerId, menuItemId);
        return ResponseEntity.ok(purchased);
    }

    @GetMapping("/customer/{customerId}/active-dine-in")
    @Operation(summary = "Lấy đơn Dine-in đang hoạt động của khách")
    public ResponseEntity<ApiResponse<OrderResponse>> getActiveDineInForCustomer(@PathVariable String customerId) {
        OrderResponse order = orderService.getActiveDineInOrderForCustomer(customerId);
        return ResponseEntity.ok(ApiResponse.success(order));
    }

    @GetMapping("/table/{tableId}")
    @Operation(summary = "Đơn hàng tại bàn")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getOrdersByTable(
            @PathVariable String tableId) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByTable(tableId)));
    }

    @GetMapping("/table/{tableId}/active")
    @Operation(summary = "Đơn đang phục vụ tại bàn")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getActiveOrdersByTable(
            @PathVariable String tableId) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getActiveOrdersByTable(tableId)));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Đơn hàng theo trạng thái")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getOrdersByStatus(
            @PathVariable OrderStatus status) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByStatus(status)));
    }

    @GetMapping("/pending-reception")
    @Operation(summary = "Đơn chờ lễ tân xác nhận")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getPendingReceptionOrders() {
        return ResponseEntity.ok(ApiResponse.success(orderService.getPendingReceptionOrders()));
    }

    @GetMapping("/kitchen")
    @Operation(summary = "Đơn cho bếp (Kitchen Display System)")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getKitchenOrders() {
        return ResponseEntity.ok(ApiResponse.success(orderService.getKitchenOrders()));
    }

    @GetMapping("/type/{orderType}")
    @Operation(summary = "Đơn hàng theo loại")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getOrdersByType(
            @PathVariable OrderType orderType) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByType(orderType)));
    }

    /**
     * Lễ tân phân công shipper → SHIPPING
     * PUT /api/orders/{orderId}/assign-shipper?shipperId=xxx&shipperName=Yyy
     */
    @PutMapping("/{orderId}/assign-shipper")
    @Operation(summary = "Phân công shipper cho đơn giao hàng", description = "Chuyển đơn sang SHIPPING và lưu thông tin shipper được phân công.")
    public ResponseEntity<ApiResponse<OrderResponse>> assignShipper(
            @PathVariable String orderId,
            @RequestParam String shipperId,
            @RequestParam(defaultValue = "") String shipperName) {
        OrderResponse order = orderService.assignShipper(orderId, shipperId, shipperName);
        return ResponseEntity.ok(ApiResponse.success("Shipper assigned successfully.", order));
    }

    /**
     * Đánh dấu đơn hàng là đã thanh toán (không cần paymentId).
     * Dùng để sửa thủ công các order bị stuck ở UNPAID dù payment đã SUCCESS.
     *
     * POST /api/orders/{orderId}/mark-paid
     */
    @PostMapping("/{orderId}/mark-paid")
    @Operation(summary = "Đánh dấu đơn hàng là PAID (retroactive fix)", description = "Cập nhật payment_status của order thành PAID. Dùng khi Kafka event bị miss.")
    public ResponseEntity<ApiResponse<OrderResponse>> markAsPaidManual(@PathVariable String orderId) {
        OrderResponse order = orderService.markAsPaid(orderId, "MANUAL_FIX", null);
        return ResponseEntity.ok(ApiResponse.success("Order payment_status updated to PAID.", order));
    }

    /**
     * Đánh dấu đã hoàn tiền cho đơn (khi có món bị hủy trên đơn PAID).
     * PUT /api/orders/{orderId}/refund?note=...
     */
    @PutMapping("/{orderId}/refund")
    @Operation(summary = "Đánh dấu đã hoàn tiền", description = "Admin/Lễ tân xác nhận đã hoàn tiền cho khách sau khi có món bị hủy.")
    public ResponseEntity<ApiResponse<OrderResponse>> markRefundCompleted(
            @PathVariable String orderId,
            @RequestParam(required = false, defaultValue = "Đã hoàn tiền") String note) {
        OrderResponse order = orderService.markRefundCompleted(orderId, note);
        return ResponseEntity.ok(ApiResponse.success("Refund marked as completed.", order));
    }

    // ===================== INVOICE =====================

    /**
     * Khách nhấn "In hóa đơn":
     * - Nếu chưa có invoice → tạo mới
     * - Nếu đã có → tăng printCount, cập nhật lastPrintedAt
     * Điều kiện: đơn phải DELIVERED / COMPLETED / CLOSED / PAID
     *
     * POST /api/orders/{orderId}/invoice
     */
    @PostMapping("/{orderId}/invoice")
    @Operation(summary = "Xuất / In hóa đơn", description = "Tạo mới hoặc cập nhật printCount. Chỉ khả dụng khi đơn đã giao xong.")
    public ResponseEntity<ApiResponse<InvoiceResponse>> generateOrUpdateInvoice(
            @PathVariable String orderId) {
        InvoiceResponse invoice = invoiceService.generateOrUpdate(orderId);
        return ResponseEntity.ok(ApiResponse.success("Invoice generated.", invoice));
    }

    /**
     * Lấy hóa đơn đã tạo (không tăng printCount)
     * GET /api/orders/{orderId}/invoice
     */
    @GetMapping("/{orderId}/invoice")
    @Operation(summary = "Lấy hóa đơn", description = "Trả về Invoice đã tạo mà không tăng printCount.")
    public ResponseEntity<ApiResponse<InvoiceResponse>> getInvoice(
            @PathVariable String orderId) {
        InvoiceResponse invoice = invoiceService.getByOrderId(orderId);
        return ResponseEntity.ok(ApiResponse.success(invoice));
    }

    /**
     * Danh sách hóa đơn của khách hàng
     * GET /api/orders/customer/{customerId}/invoices
     */
    @GetMapping("/customer/{customerId}/invoices")
    @Operation(summary = "Danh sách hóa đơn của khách")
    public ResponseEntity<ApiResponse<List<InvoiceResponse>>> getCustomerInvoices(
            @PathVariable String customerId) {
        return ResponseEntity.ok(ApiResponse.success(invoiceService.getByCustomerId(customerId)));
    }
}
