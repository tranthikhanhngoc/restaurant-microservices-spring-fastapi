package com.example.order_service.service;

import com.example.order_service.dto.request.*;
import com.example.order_service.dto.request.CreateTakeawayOrderRequest;
import com.example.order_service.dto.response.*;
import com.example.order_service.entity.*;
import com.example.order_service.entity.enums.OrderType;
import com.example.order_service.entity.enums.*;
import com.example.order_service.exception.BadRequestException;
import com.example.order_service.exception.ResourceNotFoundException;
import com.example.order_service.kafka.OrderEventProducer;
import com.example.order_service.model.Cart;
import com.example.order_service.model.CartItem;
import com.example.order_service.repository.OrderRepository;
import com.example.order_service.repository.UserCacheRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.domain.Sort;

/**
 * Service chính xử lý logic Order (Cấu trúc mới)
 */
@Service
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartService cartService;
    private final UserCacheRepository userCacheRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final MenuClientService menuClientService;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired(required = false)
    private OrderEventProducer orderEventProducer;

    public OrderService(OrderRepository orderRepository,
            CartService cartService,
            UserCacheRepository userCacheRepository,
            SimpMessagingTemplate messagingTemplate,
            MenuClientService menuClientService) {
        this.orderRepository = orderRepository;
        this.cartService = cartService;
        this.userCacheRepository = userCacheRepository;
        this.messagingTemplate = messagingTemplate;
        this.menuClientService = menuClientService;
    }

    // ===================== COMMIT ORDER =====================

    /**
     * Commit đơn hàng từ giỏ hàng cá nhân
     */
    public OrderResponse commitOrder(CommitOrderRequest request) {
        OrderType orderType = request.orderType();

        return switch (orderType) {
            case DELIVERY -> commitDeliveryOrder(request);
            case DINE_IN -> commitDineInOrder(request);
            case TAKEAWAY -> commitTakeawayOrder(request);
        };
    }

    /**
     * Commit đơn Delivery (giao hàng)
     */
    private OrderResponse commitDeliveryOrder(CommitOrderRequest request) {
        String customerId = request.customerId();

        // Lấy giỏ hàng cá nhân
        Cart cart = cartService.getRawPersonalCart(customerId);
        if (cart == null || cart.getItems().isEmpty()) {
            throw new BadRequestException("Cart is empty");
        }

        // Validate delivery info
        DeliveryInfoRequest deliveryReq = request.deliveryInfo();
        if (deliveryReq == null) {
            throw new BadRequestException("Delivery info is required for DELIVERY orders");
        }

        // Lấy thông tin khách từ user_cache hoặc request
        CustomerInfo customerInfo = buildCustomerInfo(customerId, request.customerName());

        // Build shipping details — ánh xạ đầy đủ từ DeliveryInfoRequest
        ShippingDetails shippingDetails = ShippingDetails.builder()
                .recipientName(deliveryReq.recipientName())
                .phoneNumber(deliveryReq.phoneNumber())
                .deliveryAddress(deliveryReq.address())
                .ward(deliveryReq.ward())
                .district(deliveryReq.district())
                .city(deliveryReq.city())
                .latitude(deliveryReq.latitude())
                .longitude(deliveryReq.longitude())
                .shippingFee(deliveryReq.shippingFee() != null ? deliveryReq.shippingFee() : BigDecimal.ZERO)
                .deliveryNote(deliveryReq.note())
                .status("IDLE")
                .build();

        // Lọc các món được chọn nếu có
        List<CartItem> filteredCartItems = filterCartItems(cart, request.selectedMenuItemIds());

        // Tính pricing
        List<OrderItem> orderItems = convertCartItemsToOrderItems(filteredCartItems);
        BigDecimal subtotal = orderItems.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal taxFee = subtotal.multiply(new BigDecimal("0.10"));
        BigDecimal totalAmount = subtotal.add(taxFee)
                .add(shippingDetails.getShippingFee() != null ? shippingDetails.getShippingFee() : BigDecimal.ZERO);

        BigDecimal walletDeduction = request.walletAmountUsed() != null ? BigDecimal.valueOf(request.walletAmountUsed())
                : BigDecimal.ZERO;
        totalAmount = totalAmount.subtract(walletDeduction).max(BigDecimal.ZERO);

        // Tạo 1 round duy nhất (roundId=1) để lưu vết nhân viên
        OrderRound singleRound = OrderRound.builder()
                .roundId(1)
                .status(RoundStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .note(request.note())
                .items(orderItems)
                .build();

        // Tạo đơn hàng — items chỉ lưu trong orderRounds, không lưu flat
        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .source(OrderSource.WEB_ONLINE)
                .orderType(OrderType.DELIVERY)
                .paymentMethod(null)
                .paymentStatus(PaymentStatus.UNPAID)
                .orderStatus(OrderStatus.PENDING_RECEPTION)
                .customer(customerInfo)
                .shippingDetails(shippingDetails)
                .orderRounds(new ArrayList<>(List.of(singleRound)))
                .pricing(OrderPricing.builder()
                        .subtotal(subtotal)
                        .taxFee(taxFee)
                        .walletDeduction(walletDeduction)
                        .totalAmount(totalAmount)
                        .build())
                .note(request.note())
                .build();

        order = orderRepository.save(order);

        // Xóa giỏ hàng (một phần hoặc toàn bộ)
        cleanupCart(customerId, request.selectedMenuItemIds());

        log.info("Created DELIVERY order {} for customer {}", order.getOrderCode(), customerId);

        // Thông báo cho Lễ tân có đơn đặt món Online mới
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationOrderCreated(order);
        }

        // Không publish Kafka event tại đây — chờ lễ tân xác nhận trước
        // (publishOrderCreatedEvent sẽ được gọi trong confirmByReception)

        return toOrderResponse(order);
    }

    /**
     * Commit đơn Dine-in (tại quán) — Tìm đơn OPENING sẵn của bàn (tạo bởi Kafka
     * khi quét QR)
     * và thêm lượt gọi món đầu tiên (PENDING) vào đơn đó.
     */
    private OrderResponse commitDineInOrder(CommitOrderRequest request) {
        String tableId = request.tableId();
        String customerId = request.customerId();

        if (tableId == null) {
            throw new BadRequestException("Table ID is required for DINE_IN orders");
        }

        // Lấy giỏ hàng cá nhân
        Cart cart = cartService.getRawPersonalCart(customerId);
        if (cart == null || cart.getItems().isEmpty()) {
            throw new BadRequestException("Cart is empty");
        }

        // Tìm đơn DINE_IN đang OPENING của bàn (được tạo sẵn khi khách quét QR)
        Order order = orderRepository.findByTableIdAndOrderStatus(tableId, OrderStatus.OPENING)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "tableId+OPENING", tableId));

        // Xác định roundId tiếp theo
        List<OrderRound> rounds = order.getOrderRounds();
        if (rounds == null) {
            rounds = new ArrayList<>();
            order.setOrderRounds(rounds);
        }
        int nextRoundId = rounds.stream()
                .mapToInt(OrderRound::getRoundId)
                .max()
                .orElse(0) + 1;

        // Lọc món được chọn
        List<CartItem> filteredCartItems = filterCartItems(cart, request.selectedMenuItemIds());

        // Chuyển items theo request hiện tại -> OrderItem list
        List<OrderItem> roundItems = convertCartItemsToOrderItems(filteredCartItems);

        // Tạo lượt mới
        OrderRound newRound = OrderRound.builder()
                .roundId(nextRoundId)
                .status(RoundStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .note(request.note())
                .items(roundItems)
                .build();
        rounds.add(newRound);

        // Sử dụng logic nhận diện Waiter đặt hộ
        if (request.serverId() != null && request.customerId() != null
                && request.customerId().equals(request.serverId())) {
            // Waiter mượn giỏ hàng (staffId) để gọi nón hộ khách -> không dùng Waiter lầm
            // Customer
            order.setCustomer(null);
            if (order.getRestaurantDetails() == null)
                order.setRestaurantDetails(RestaurantDetails.builder().build());
            order.getRestaurantDetails().setServerId(request.serverId());
            if (order.getNote() != null) {
                order.setNote(order.getNote() + " | Created by Server: " + request.serverName());
            } else {
                order.setNote("Created by Server: " + request.serverName());
            }
        } else if (order.getCustomer() == null) {
            // Khách tự đặt
            order.setCustomer(buildCustomerInfo(customerId, request.customerName()));
        }

        // Tính lại pricing tổng
        BigDecimal newSubtotal = rounds.stream()
                .flatMap(r -> r.getItems().stream())
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal taxFee = newSubtotal.multiply(new BigDecimal("0.10"));
        BigDecimal walletDeduction = request.walletAmountUsed() != null ? BigDecimal.valueOf(request.walletAmountUsed())
                : BigDecimal.ZERO;
        BigDecimal totalAmount = newSubtotal.add(taxFee).subtract(walletDeduction).max(BigDecimal.ZERO);
        order.setPricing(OrderPricing.builder()
                .subtotal(newSubtotal)
                .taxFee(taxFee)
                .walletDeduction(walletDeduction)
                .totalAmount(totalAmount)
                .build());

        order = orderRepository.save(order);
        cleanupCart(customerId, request.selectedMenuItemIds());

        log.info("Added round {} to DINE_IN order {} for table {} by customer {} ({} items)",
                nextRoundId, order.getOrderCode(), tableId, customerId, roundItems.size());

        // Thông báo cho Phục vụ có lượt món mới chờ xác nhận
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationPendingRound(order, nextRoundId);
        }

        broadcastOrderUpdate(tableId, order);
        return toOrderResponse(order);
    }

    /**
     * Lấy tất cả đơn hàng với các bộ lọc (Admin/Reporting)
     */
    public List<OrderResponse> getAllOrders(LocalDateTime start, LocalDateTime end, OrderStatus status, OrderType type) {
        Criteria criteria = new Criteria();
        List<Criteria> andCriteria = new ArrayList<>();

        if (start != null && end != null) {
            andCriteria.add(Criteria.where("created_at").gte(start).lte(end));
        }
        if (status != null) {
            andCriteria.add(Criteria.where("order_status").is(status));
        }
        if (type != null) {
            andCriteria.add(Criteria.where("order_type").is(type));
        }

        if (!andCriteria.isEmpty()) {
            criteria.andOperator(andCriteria.toArray(new Criteria[0]));
        }

        org.springframework.data.mongodb.core.query.Query query = new org.springframework.data.mongodb.core.query.Query(criteria)
                .with(Sort.by(Sort.Direction.DESC, "created_at"))
                .limit(200); // Giới hạn 200 đơn gần nhất nếu không có paging

        List<Order> orders = mongoTemplate.find(query, Order.class);
        return orders.stream().map(this::toOrderResponse).collect(Collectors.toList());
    }

    /**
     * Commit đơn Takeaway (mang đi)
     */
    private OrderResponse commitTakeawayOrder(CommitOrderRequest request) {
        String customerId = request.customerId();

        Cart cart = cartService.getRawPersonalCart(customerId);
        if (cart == null || cart.getItems().isEmpty()) {
            throw new BadRequestException("Cart is empty");
        }

        CustomerInfo customerInfo = buildCustomerInfo(customerId, request.customerName());

        List<CartItem> filteredCartItems = filterCartItems(cart, request.selectedMenuItemIds());
        List<OrderItem> orderItems = convertCartItemsToOrderItems(filteredCartItems);
        BigDecimal subtotal = orderItems.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Tạo 1 round duy nhất (roundId=1) để lưu vết nhân viên
        OrderRound singleRound = OrderRound.builder()
                .roundId(1)
                .status(RoundStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .note(request.note())
                .items(orderItems)
                .build();

        BigDecimal taxFee = subtotal.multiply(new BigDecimal("0.10"));
        BigDecimal walletDeduction = request.walletAmountUsed() != null ? BigDecimal.valueOf(request.walletAmountUsed())
                : BigDecimal.ZERO;
        BigDecimal totalAmount = subtotal.add(taxFee).subtract(walletDeduction).max(BigDecimal.ZERO);
        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .source(OrderSource.WEB_ONLINE)
                .orderType(OrderType.TAKEAWAY)
                .paymentStatus(PaymentStatus.UNPAID)
                .orderStatus(OrderStatus.PENDING_RECEPTION)
                .customer(customerInfo)
                .orderRounds(new ArrayList<>(List.of(singleRound)))
                .pricing(OrderPricing.builder()
                        .subtotal(subtotal)
                        .taxFee(taxFee)
                        .walletDeduction(walletDeduction)
                        .totalAmount(totalAmount)
                        .build())
                .note(request.note())
                .build();

        order = orderRepository.save(order);
        cleanupCart(customerId, request.selectedMenuItemIds());

        log.info("Created TAKEAWAY order {} for customer {}", order.getOrderCode(), customerId);

        // Thông báo cho Lễ tân có đơn đặt món Online mới (Mang đi từ Web)
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationOrderCreated(order);
        }

        return toOrderResponse(order);
    }

    /**
     * Lễ tân tạo đơn Takeaway trực tiếp (POS-style, không cần giỏ hàng Redis).
     * <p>
     * Luồng:
     * 1. Lễ tân gọi POST /api/orders/takeaway/staff với danh sách món.
     * 2. Hệ thống fetch thông tin + giá từng món qua MenuClientService.
     * 3. Tạo đơn với orderType=TAKEAWAY, source=IN_RESTAURANT,
     * orderStatus=CONFIRMED_BY_RECEPTION, paymentStatus=UNPAID.
     * 4. Sau khi nhận OrderResponse (orderId), Lễ tân tiếp tục gọi API
     * thanh toán (VNPAY / SEPAY / CASH) để hoàn tất đơn ngay tại quầy.
     */
    public OrderResponse createTakeawayByReceptionist(CreateTakeawayOrderRequest request) {
        // --- Build OrderItems từ danh sách món do lễ tân chọn ---
        List<OrderItem> orderItems = request.items().stream()
                .map(item -> {
                    CartItem snapshot = menuClientService.createCartItemSnapshot(
                            item.menuItemId(), item.quantity());
                    return convertCartItemToOrderItem(snapshot);
                })
                .collect(Collectors.toList());

        if (orderItems.isEmpty()) {
            throw new BadRequestException("Danh sách món không hợp lệ hoặc không thể lấy thông tin từ Menu Service.");
        }

        // --- Tính giá ---
        BigDecimal subtotal = orderItems.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal taxFee = subtotal.multiply(new BigDecimal("0.10"));
        BigDecimal totalAmount = subtotal.add(taxFee);

        // --- Build round duy nhất, trạng thái CONFIRMED (lễ tân đã xác nhận) ---
        StaffInfo receptionistInfo = StaffInfo.builder()
                .id(request.staffId())
                .name(request.staffName() != null ? request.staffName() : request.staffId())
                .build();

        OrderRound singleRound = OrderRound.builder()
                .roundId(1)
                .status(RoundStatus.CONFIRMED)
                .createdAt(LocalDateTime.now())
                .confirmedBy(receptionistInfo)
                .confirmedAt(LocalDateTime.now())
                .note(request.note())
                .items(orderItems)
                .build();

        // --- Build thông tin khách (tuỳ chọn, khách vãng lai không cần tài khoản) ---
        CustomerInfo customerInfo = null;
        if (request.customerId() != null && !request.customerId().isBlank()) {
            customerInfo = buildCustomerInfo(request.customerId(), request.customerName());
        } else if (request.customerName() != null || request.customerPhone() != null) {
            customerInfo = CustomerInfo.builder()
                    .userId(null)
                    .name(request.customerName())
                    .phone(request.customerPhone())
                    .build();
        }

        // --- Build RestaurantDetails lưu thông tin lễ tân tạo đơn ---
        RestaurantDetails restaurantDetails = RestaurantDetails.builder()
                .receptionistId(request.staffId())
                .build();

        // --- Tạo đơn ---
        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .source(OrderSource.IN_RESTAURANT) // Tạo tại quầy
                .orderType(OrderType.TAKEAWAY)
                .paymentStatus(PaymentStatus.UNPAID)
                .orderStatus(OrderStatus.CONFIRMED_BY_RECEPTION) // Bỏ qua bước chờ xác nhận
                .customer(customerInfo)
                .restaurantDetails(restaurantDetails)
                .orderRounds(new ArrayList<>(List.of(singleRound)))
                .pricing(OrderPricing.builder()
                        .subtotal(subtotal)
                        .taxFee(taxFee)
                        .walletDeduction(BigDecimal.ZERO)
                        .totalAmount(totalAmount)
                        .build())
                .note(request.note())
                .build();

        order = orderRepository.save(order);
        log.info("Receptionist {} created TAKEAWAY order {} (source=IN_RESTAURANT, items={}, total={})",
                request.staffId(), order.getOrderCode(), orderItems.size(), totalAmount);

        // Thông báo cho Đầu bếp có đơn mang đi mới
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationNewTakeawayOrder(order);
        }

        return toOrderResponse(order);
    }

    // ===================== ORDER STATUS MANAGEMENT =====================

    /**
     * Internal API: Tạo đơn DINE_IN với danh sách món đặt trước.
     * Được gọi bởi Reservation-Service khi lễ tân check-in khách có đặt trước bàn
     * và món.
     */
    public void createDineInWithPreOrder(
            com.example.order_service.dto.request.CreateDineInWithPreOrderRequest request) {
        log.info("Creating DINE_IN order from Pre-Order for Reservation: {}", request.reservationId());

        // Lấy thông tin giá từ MenuService cho từng món
        List<OrderItem> orderItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (com.example.order_service.dto.request.PreOrderItemDto itemDto : request.preOrderItems()) {
            CartItem snapshot = menuClientService.createCartItemSnapshot(itemDto.menuItemId(), itemDto.quantity());
            OrderItem orderItem = convertCartItemToOrderItem(snapshot);

            orderItems.add(orderItem);
            subtotal = subtotal.add(orderItem.getSubtotal());
        }

        if (orderItems.isEmpty()) {
            log.warn("Pre-order creation failed: No valid items found from menu for reservation {}",
                    request.reservationId());
            return;
        }

        // Tính toán các loại phí cho đơn Dine-in
        BigDecimal taxFee = subtotal.multiply(new BigDecimal("0.10"));
        BigDecimal totalAmount = subtotal.add(taxFee);

        // Build Round 1 chứa các món đặt trước
        OrderRound round1 = OrderRound.builder()
                .roundId(1)
                .status(RoundStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .note("Pre-Ordered Items (Auto-generated at Check-in)")
                .items(orderItems)
                .build();

        // Build Customer Info
        CustomerInfo customerInfo = null;
        if (request.customerId() != null && !request.customerId().isBlank()) {
            customerInfo = buildCustomerInfo(request.customerId(), request.customerName());
        } else if (request.customerName() != null) {
            customerInfo = CustomerInfo.builder()
                    .userId(null)
                    .name(request.customerName())
                    .build();
        }

        // Build RestaurantDetails Info
        RestaurantDetails restaurantDetails = RestaurantDetails.builder()
                .tableId(request.tableId())
                .build();

        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .source(OrderSource.IN_RESTAURANT)
                .orderType(OrderType.DINE_IN)
                .paymentStatus(PaymentStatus.UNPAID)
                .orderStatus(OrderStatus.OPENING)
                .restaurantDetails(restaurantDetails)
                .customer(customerInfo)
                .orderRounds(new ArrayList<>(List.of(round1)))
                .pricing(OrderPricing.builder()
                        .subtotal(subtotal)
                        .taxFee(taxFee)
                        .walletDeduction(BigDecimal.ZERO)
                        .totalAmount(totalAmount)
                        .build())
                .note("DINE_IN order generated from Reservation: " + request.reservationId())
                .build();

        order = orderRepository.save(order);

        log.info("Successfully created DINE_IN Order {} from Pre-order for table {}", order.getOrderCode(),
                request.tableName());

        // Publish event cho Phục vụ xác nhận lượt món này
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationPendingRound(order, 1);
        }

        broadcastOrderUpdate(order.getRestaurantDetails().getTableId(), order);
    }

    /**
     * Lễ tân xác nhận đơn Online
     */
    public OrderResponse confirmByReception(String orderId, String receptionistId) {
        Order order = getOrderOrThrow(orderId);

        if (order.getOrderStatus() == OrderStatus.CONFIRMED_BY_RECEPTION) {
            log.info("Order {} already confirmed by reception (or via payment)", order.getOrderCode());
            return toOrderResponse(order);
        }

        if (order.getOrderStatus() != OrderStatus.PENDING_RECEPTION) {
            throw new BadRequestException(
                    "Order is not pending reception confirmation. Current status: " + order.getOrderStatus());
        }

        order.setOrderStatus(OrderStatus.CONFIRMED_BY_RECEPTION);
        if (order.getRestaurantDetails() == null) {
            order.setRestaurantDetails(RestaurantDetails.builder().build());
        }
        order.getRestaurantDetails().setReceptionistId(receptionistId);

        // Cập nhật round đầu tiên (roundId=1) nếu có — lưu vết lễ tân
        if (order.getOrderRounds() != null && !order.getOrderRounds().isEmpty()) {
            OrderRound round = order.getOrderRounds().stream()
                    .filter(r -> r.getRoundId() == 1)
                    .findFirst()
                    .orElse(order.getOrderRounds().get(0));
            if (round.getStatus() == RoundStatus.PENDING) {
                StaffInfo receptionistInfo = StaffInfo.builder()
                        .id(receptionistId).name(receptionistId).build();
                round.setStatus(RoundStatus.CONFIRMED);
                round.setConfirmedBy(receptionistInfo);
                round.setConfirmedAt(LocalDateTime.now());
            }
        }

        order = orderRepository.save(order);
        log.info("Order {} confirmed by reception {}", order.getOrderCode(), receptionistId);

        // Publish Kafka event cho shipping-service tạo Shipment (chỉ DELIVERY)
        if (order.getOrderType() == OrderType.DELIVERY) {
            publishOrderCreatedEvent(order);
            log.info("Published order event for DELIVERY order {} after reception confirmation",
                    order.getOrderCode());
        }

        return toOrderResponse(order);
    }

    /**
     * Phục vụ xác nhận lượt gọi món (PENDING → CONFIRMED).
     * Sau bước này, Bếp mới thấy đơn và bấm COOKING.
     */
    public OrderResponse confirmRoundByServer(String orderId, int roundId, String serverId, String serverName) {
        Order order = getOrderOrThrow(orderId);

        List<OrderRound> rounds = order.getOrderRounds();
        OrderRound round = rounds.stream()
                .filter(r -> r.getRoundId() == roundId)
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Round", "roundId", String.valueOf(roundId)));

        if (round.getStatus() != RoundStatus.PENDING) {
            throw new BadRequestException("Round " + roundId + " is not in PENDING status");
        }

        StaffInfo serverInfo = StaffInfo.builder().id(serverId).name(serverName).build();

        round.setStatus(RoundStatus.CONFIRMED);
        round.setConfirmedBy(serverInfo);
        round.setConfirmedAt(LocalDateTime.now());

        if (order.getRestaurantDetails() == null) {
            order.setRestaurantDetails(RestaurantDetails.builder().build());
        }
        order.getRestaurantDetails().setServerId(serverId);

        order = orderRepository.save(order);
        log.info("Round {} of order {} confirmed by server {} ({})", roundId, order.getOrderCode(), serverId,
                serverName);

        // Thông báo cho Đầu bếp và Khách hàng
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationNewRoundConfirmed(order, roundId);
            orderEventProducer.publishNotificationToCustomer(order, "Đã xác nhận món ăn",
                    "Lượt món số " + roundId + " của bạn đã được xác nhận và đang gửi xuống bếp.");
        }

        broadcastOrderUpdate(order.getRestaurantDetails().getTableId(), order);
        return toOrderResponse(order);
    }

    /**
     * Cập nhật trạng thái đơn hàng chung
     */
    public OrderResponse updateOrderStatus(String orderId, UpdateOrderStatusRequest request) {
        Order order = getOrderOrThrow(orderId);

        OrderStatus newStatus = request.status();
        validateStatusTransition(order.getOrderStatus(), newStatus);

        order.setOrderStatus(newStatus);
        order = orderRepository.save(order);

        log.info("Order {} status updated to {}", order.getOrderCode(), newStatus);

        // Khi COMPLETED hoặc DELIVERED → Bắn Kafka event hoàn thành
        if (newStatus == OrderStatus.COMPLETED || newStatus == OrderStatus.DELIVERED) {
            publishOrderCompletedEvent(order);
        }

        // Khi COMPLETED (đơn online hoàn tất) → Cộng điểm & hạng người dùng
        if (newStatus == OrderStatus.COMPLETED && orderEventProducer != null) {
            if (order.getCustomer() != null && order.getCustomer().getUserId() != null) {
                orderEventProducer.publishOrderPaid(order);
                log.info("📤 Triggered loyalty points for order {} on {}", order.getOrderCode(), newStatus);
            } else {
                log.info("ℹ️ Order {} skipped loyalty points: No real customer details (Guest/Waiter made).",
                        order.getOrderCode());
            }
        }

        if (newStatus == OrderStatus.PAYMENT_WAITING && orderEventProducer != null) {
            orderEventProducer.publishNotificationPaymentWaiting(order);
        }

        // Broadcast cho Dine-in
        if (order.getRestaurantDetails() != null && order.getRestaurantDetails().getTableId() != null) {
            broadcastOrderUpdate(order.getRestaurantDetails().getTableId(), order);
        }

        return toOrderResponse(order);
    }

    /**
     * Đánh dấu đã thanh toán (gọi từ Kafka consumer khi Payment báo thành công).
     * CHỈ cập nhật paymentStatus = PAID.
     * KHÔNG tự chuyển orderStatus — lễ tân phải xác nhận thủ công.
     * Điểm loyalty sẽ được cộng khi đơn chuyển sang COMPLETED.
     */
    public OrderResponse markAsPaid(String orderId, String paymentId, String paymentMethodStr) {
        Order order = getOrderOrThrow(orderId);

        order.setPaymentStatus(PaymentStatus.PAID);

        if (paymentMethodStr != null && !paymentMethodStr.isEmpty()) {
            try {
                String mappedMethod = paymentMethodStr.toUpperCase();
                PaymentMethod pm = PaymentMethod.valueOf(mappedMethod);
                order.setPaymentMethod(pm);
            } catch (IllegalArgumentException e) {
                log.warn("Unknown Payment Method from Kafka: {}", paymentMethodStr);
            }
        }

        // Tự động chuyển orderStatus = PAID đối với DINE_IN nếu đang ở luồng thanh toán
        if (order.getOrderType() == OrderType.DINE_IN) {
            order.setOrderStatus(OrderStatus.PAID);

            // Cộng điểm ngay lập tức cho khách khi thanh toán xong DINE_IN (Quét mã QR tại
            // bàn)
            if (orderEventProducer != null) {
                if (order.getCustomer() != null && order.getCustomer().getUserId() != null) {
                    orderEventProducer.publishOrderPaid(order);
                    log.info("📤 Triggered loyalty points for DINE_IN order {} on PAID", order.getOrderCode());
                }
                // Thông báo cho Lễ tân và Phục vụ
                orderEventProducer.publishNotificationOrderPaidSuccess(order);
            }
        }

        order = orderRepository.save(order);
        log.info("Order {} marked as PAID (paymentId={}, method={}). OrderStatus remains: {}",
                order.getOrderCode(), paymentId, paymentMethodStr, order.getOrderStatus());

        return toOrderResponse(order);
    }

    /**
     * Cập nhật Tips và VAT cho đơn.
     */
    public OrderResponse applyCheckoutFees(String orderId, ApplyCheckoutFeesRequest request) {
        Order order = getOrderOrThrow(orderId);
        if (order.getOrderType() != OrderType.DINE_IN) {
            throw new BadRequestException("Chỉ đơn tại bàn mới được áp dụng phụ phí.");
        }

        OrderPricing pricing = order.getPricing();
        if (pricing == null) {
            pricing = new OrderPricing();
            pricing.setSubtotal(BigDecimal.ZERO);
            pricing.setWalletDeduction(BigDecimal.ZERO);
            order.setPricing(pricing);
        }

        BigDecimal subtotal = pricing.getSubtotal() != null ? pricing.getSubtotal() : BigDecimal.ZERO;
        BigDecimal wallet = pricing.getWalletDeduction() != null ? pricing.getWalletDeduction() : BigDecimal.ZERO;

        BigDecimal taxFee = BigDecimal.ZERO;
        if (request.isApplyVat()) {
            taxFee = subtotal.multiply(new BigDecimal("0.1"));
        }
        pricing.setTaxFee(taxFee);

        BigDecimal tipAmount = request.getTipAmount() != null ? request.getTipAmount() : BigDecimal.ZERO;
        pricing.setTipAmount(tipAmount);

        // totalAmount = subtotal + taxFee + tipAmount - walletDeduction +
        // shippingFee(always 0 for dine-in)
        BigDecimal totalAmount = subtotal.add(taxFee).add(tipAmount).subtract(wallet);
        if (totalAmount.compareTo(BigDecimal.ZERO) < 0) {
            totalAmount = BigDecimal.ZERO;
        }
        pricing.setTotalAmount(totalAmount);

        order = orderRepository.save(order);
        log.info("checkout fees applied for order {}: tip={}, vat={}, total={}",
                order.getOrderCode(), tipAmount, taxFee, totalAmount);
        return toOrderResponse(order);
    }

    /**
     * Hủy đơn hàng.
     * Cho phép hủy khi: PENDING_RECEPTION hoặc CONFIRMED_BY_RECEPTION.
     * Nếu đã thanh toán (PAID) → publish Kafka event để payment-service hoàn tiền
     * vào ví.
     */
    public OrderResponse cancelOrder(String orderId, String reason, String staffId) {
        Order order = getOrderOrThrow(orderId);

        // Chỉ cho phép hủy khi chưa bắt đầu nấu
        List<OrderStatus> cancellable = Arrays.asList(
                OrderStatus.PENDING_RECEPTION,
                OrderStatus.CONFIRMED_BY_RECEPTION);

        if (!cancellable.contains(order.getOrderStatus())) {
            throw new BadRequestException("Không thể hủy đơn ở trạng thái: " + order.getOrderStatus()
                    + ". Chỉ hủy được khi đơn chưa bắt đầu nấu.");
        }

        order.setOrderStatus(OrderStatus.CANCELLED);
        order.setCancelledByStaffId(staffId);
        order.setNote((order.getNote() != null ? order.getNote() + " | " : "") + "Cancelled by receptionist (" + staffId
                + "): " + reason);

        // Nếu đã thanh toán → hoàn tiền vào ví qua Kafka
        if (order.getPaymentStatus() == PaymentStatus.PAID && orderEventProducer != null) {
            double refundAmount = 0.0;
            if (order.getPricing() != null && order.getPricing().getTotalAmount() != null) {
                refundAmount = order.getPricing().getTotalAmount().doubleValue();
            }
            if (refundAmount > 0) {
                orderEventProducer.publishOrderCancelled(order, refundAmount);
                log.info("📤 Published refund event for cancelled PAID order {}, amount {}",
                        order.getOrderCode(), refundAmount);
            }
        }

        order = orderRepository.save(order);
        log.info("Order {} cancelled: {}", order.getOrderCode(), reason);
        return toOrderResponse(order);
    }

    /**
     * Khách hàng xác nhận đã nhận hàng (DELIVERED → COMPLETED).
     * Cộng điểm loyalty cho khách khi hoàn tất.
     */
    public OrderResponse confirmDelivered(String orderId) {
        Order order = getOrderOrThrow(orderId);

        if (order.getOrderStatus() != OrderStatus.DELIVERED) {
            throw new BadRequestException(
                    "Đơn hàng không ở trạng thái DELIVERED. Trạng thái hiện tại: " + order.getOrderStatus());
        }

        order.setOrderStatus(OrderStatus.COMPLETED);
        order = orderRepository.save(order);

        log.info("✅ Order {} confirmed as delivered by customer → COMPLETED", order.getOrderCode());

        // Cộng điểm loyalty
        if (orderEventProducer != null) {
            orderEventProducer.publishOrderPaid(order);
            log.info("📤 Triggered loyalty points for order {} on customer-confirmed COMPLETED", order.getOrderCode());
        }

        // Publish order completed event
        publishOrderCompletedEvent(order);

        return toOrderResponse(order);
    }

    /**
     * Lễ tân phân công shipper → SHIPPING
     * Lưu thông tin shipper vào restaurantDetails
     */
    public OrderResponse assignShipper(String orderId, String shipperId, String shipperName) {
        Order order = getOrderOrThrow(orderId);

        if (order.getOrderStatus() != OrderStatus.READY_FOR_DELIVERY
                && order.getOrderStatus() != OrderStatus.READY_AT_COUNTER
                && order.getOrderStatus() != OrderStatus.PREPARING_FOR_DELIVERY) {
            throw new BadRequestException(
                    "Cannot assign shipper to order in status: " + order.getOrderStatus());
        }

        order.setOrderStatus(OrderStatus.SHIPPING);

        // Lưu thông tin shipper vào restaurantDetails
        if (order.getRestaurantDetails() == null) {
            order.setRestaurantDetails(RestaurantDetails.builder().build());
        }
        order.getRestaurantDetails().setShipperId(shipperId);
        order.getRestaurantDetails().setShipperName(shipperName);
        order.getRestaurantDetails().setShipperAssignedAt(LocalDateTime.now());

        order = orderRepository.save(order);
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationOrderShipped(order);
        }
        log.info("Order {} assigned to shipper {} ({}) → SHIPPING", order.getOrderCode(), shipperId, shipperName);
        return toOrderResponse(order);
    }

    /**
     * Bếp từ chối nấu một món cụ thể trong lượt.
     * - Ghi lý do vào chính item.cancelReason (không ghi vào order.note)
     * - Nếu TẤT CẢ items trong lượt bị CANCELLED → round → CANCELLED
     * - Nếu không còn round nào ACTIVE → đơn → CANCELLED
     */
    public OrderResponse cancelRoundItem(String orderId, int roundId, String menuItemId, String reason,
            String staffId) {
        Order order = getOrderOrThrow(orderId);

        if (order.getOrderRounds() == null || order.getOrderRounds().isEmpty()) {
            throw new BadRequestException("Order has no rounds");
        }

        OrderRound round = order.getOrderRounds().stream()
                .filter(r -> r.getRoundId() == roundId)
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Round", "roundId", String.valueOf(roundId)));

        // Đánh dấu món cụ thể là CANCELLED — lưu lý do ngay trong item
        OrderItem cancelledItem = null;
        for (OrderItem item : round.getItems()) {
            if (menuItemId.equals(item.getMenuItemId())) {
                if (item.getItemStatus() == ItemStatus.CANCELLED) {
                    throw new BadRequestException("Item is already cancelled: " + item.getName());
                }
                // Cho phép hủy ở bất kỳ trạng thái nào (trừ CANCELLED)
                item.setItemStatus(ItemStatus.CANCELLED);
                item.setCancelReason(reason != null ? reason : "Bếp từ chối");
                cancelledItem = item;

                // Thông báo cho Phục vụ biết món bị hủy
                if (orderEventProducer != null) {
                    orderEventProducer.publishNotificationItemCancelledByChef(order, item.getName(),
                            item.getCancelReason());
                }
                break;
            }
        }
        if (cancelledItem == null) {
            throw new ResourceNotFoundException("Item", "menuItemId", menuItemId);
        }

        // ==================== XỬ LÝ TIỀN ====================
        BigDecimal cancelledAmount = cancelledItem.getSubtotal(); // unitPrice * quantity

        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            // Đơn ĐÃ THANH TOÁN → ghi nhận hoàn tiền (không sửa totalAmount)
            RefundDetails refund = order.getRefundDetails();
            if (refund == null) {
                refund = RefundDetails.builder()
                        .refundAmount(BigDecimal.ZERO)
                        .refundStatus("NONE")
                        .build();
            }
            refund.setRefundAmount(refund.getRefundAmount().add(cancelledAmount));
            refund.setRefundStatus("PENDING");
            order.setRefundDetails(refund);
            log.info("Order {} (PAID): refund +{} → total refund = {}",
                    order.getOrderCode(), cancelledAmount, refund.getRefundAmount());
        } else {
            // Đơn CHƯA THANH TOÁN (COD/CASH) → trừ tiền trực tiếp
            if (order.getPricing() != null) {
                OrderPricing pricing = order.getPricing();
                BigDecimal newSubtotal = pricing.getSubtotal().subtract(cancelledAmount);
                if (newSubtotal.compareTo(BigDecimal.ZERO) < 0)
                    newSubtotal = BigDecimal.ZERO;
                pricing.setSubtotal(newSubtotal);

                // Tính lại totalAmount = subtotal + shippingFee (nếu có)
                BigDecimal shippingFee = BigDecimal.ZERO;
                if (order.getShippingDetails() != null && order.getShippingDetails().getShippingFee() != null) {
                    shippingFee = order.getShippingDetails().getShippingFee();
                }
                pricing.setTotalAmount(newSubtotal.add(shippingFee));
                log.info("Order {} (UNPAID): subtotal -{} → new subtotal={}, totalAmount={}",
                        order.getOrderCode(), cancelledAmount, newSubtotal, pricing.getTotalAmount());
            }
        }

        // ==================== CASCADE: Round → Order ====================
        boolean allItemsCancelled = round.getItems().stream()
                .allMatch(i -> i.getItemStatus() == ItemStatus.CANCELLED);

        if (allItemsCancelled && round.getStatus() != RoundStatus.CANCELLED) {
            round.setStatus(RoundStatus.CANCELLED);
            round.setCancelledAt(LocalDateTime.now());
            round.setCancelReason(reason != null ? "[Bếp từ chối] " + reason : "[Bếp từ chối]");
            log.info("Round {} of order {} auto-cancelled (all items rejected)", roundId, order.getOrderCode());

            boolean noActiveRounds = order.getOrderRounds().stream()
                    .noneMatch(r -> r.getStatus() == RoundStatus.COOKING
                            || r.getStatus() == RoundStatus.CONFIRMED
                            || r.getStatus() == RoundStatus.PENDING);

            List<OrderStatus> cancellableByChef = Arrays.asList(
                    OrderStatus.PREPARING,
                    OrderStatus.CONFIRMED_BY_RECEPTION);

            if (noActiveRounds && cancellableByChef.contains(order.getOrderStatus())) {
                order.setOrderStatus(OrderStatus.CANCELLED);
                log.info("Order {} auto-cancelled: all rounds have no active items", order.getOrderCode());
            }
        }

        order = orderRepository.save(order);
        log.info("Item {} in round {} of order {} cancelled by staff {}: {}", menuItemId, roundId, order.getOrderCode(),
                staffId, reason);
        return toOrderResponse(order);
    }

    /**
     * THÊM LƯỢT GỌI MÓN MỚI vào đơn DINE_IN đang mở
     *
     * Giỏ hàng cá nhân ⇒ OrderRound mới (roundId = max+1)
     * Đơn tổng vẫn giữ status=OPEN, lượt mới status=PENDING_SERVER
     * Pricing được tính lại tổng của TẤT CẢ các lượt
     */
    public OrderResponse addOrderRound(String orderId, AddOrderRoundRequest request) {
        String customerId = request.customerId();
        Order order = getOrderOrThrow(orderId);

        if (order.getOrderType() != OrderType.DINE_IN) {
            throw new BadRequestException("Only DINE_IN orders support multiple rounds");
        }
        if (order.getOrderStatus() == OrderStatus.COMPLETED ||
                order.getOrderStatus() == OrderStatus.CANCELLED ||
                order.getOrderStatus() == OrderStatus.PAYMENT_WAITING ||
                order.getOrderStatus() == OrderStatus.PAID ||
                order.getOrderStatus() == OrderStatus.CLOSED) {
            throw new BadRequestException("Cannot add round to order in status: " + order.getOrderStatus());
        }

        Cart cart = cartService.getRawPersonalCart(customerId);
        if (cart == null || cart.getItems().isEmpty()) {
            throw new BadRequestException("Cart is empty");
        }

        // Xác định roundId tiếp theo
        List<OrderRound> rounds = order.getOrderRounds();
        if (rounds == null) {
            rounds = new ArrayList<>();
            order.setOrderRounds(rounds);
        }
        int nextRoundId = rounds.stream()
                .mapToInt(OrderRound::getRoundId)
                .max()
                .orElse(0) + 1;

        // Lọc các món được chọn nếu có
        List<CartItem> filteredCartItems = filterCartItems(cart, request.selectedMenuItemIds());

        // Chuyển cart items ⇒ OrderItem list
        List<OrderItem> roundItems = convertCartItemsToOrderItems(filteredCartItems);

        // Tạo OrderRound mới
        OrderRound newRound = OrderRound.builder()
                .roundId(nextRoundId)
                .status(RoundStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .note(request.note())
                .items(roundItems)
                .build();

        rounds.add(newRound);

        // Tính lại pricing tổng (tất cả lượt)
        BigDecimal newSubtotal = rounds.stream()
                .flatMap(r -> r.getItems().stream())
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setPricing(OrderPricing.builder()
                .subtotal(newSubtotal)
                .totalAmount(newSubtotal)
                .build());

        // Đơn tổng giữ nguyên OPEN — trạng thái mới nằm trong lượt
        // Không đổi orderStatus nữa

        order = orderRepository.save(order);
        cleanupCart(customerId, request.selectedMenuItemIds());

        log.info("Added round {} to DINE_IN order {} by customer {} ({} items)",
                nextRoundId, order.getOrderCode(), customerId, roundItems.size());

        // Thông báo cho Phục vụ có lượt món mới chờ xác nhận
        if (orderEventProducer != null) {
            orderEventProducer.publishNotificationPendingRound(order, nextRoundId);
        }

        if (order.getRestaurantDetails() != null &&
                order.getRestaurantDetails().getTableId() != null) {
            broadcastOrderUpdate(order.getRestaurantDetails().getTableId(), order);
        }

        return toOrderResponse(order);
    }

    /**
     * Cập nhật trạng thái một lượt gọi món.
     * Cho phép luồng: CONFIRMED → COOKING → READY → SERVING → COMPLETED
     */
    public OrderResponse updateRoundStatus(String orderId, int roundId, String status, String staffId,
            String staffName) {
        Order order = getOrderOrThrow(orderId);

        if (order.getOrderRounds() == null || order.getOrderRounds().isEmpty()) {
            throw new BadRequestException("Order has no rounds");
        }

        List<OrderRound> rounds = order.getOrderRounds();
        OrderRound round = rounds.stream()
                .filter(r -> r.getRoundId() == roundId)
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Round", "roundId", String.valueOf(roundId)));

        RoundStatus newStatus;
        try {
            newStatus = RoundStatus.valueOf(status);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid round status: " + status);
        }

        // Với đơn online (không phải DINE_IN): nếu round đang PENDING và bếp muốn bắt
        // đầu COOKING,
        // tự động confirm trước (bỏ qua bước phục vụ/lễ tân vì đã thanh toán rồi)
        if (newStatus == RoundStatus.COOKING
                && round.getStatus() == RoundStatus.PENDING
                && order.getOrderType() != OrderType.DINE_IN) {
            round.setStatus(RoundStatus.CONFIRMED);
            round.setConfirmedAt(LocalDateTime.now());
            log.info("Auto-confirmed round {} of online order {} before COOKING", roundId, orderId);
        }

        // Validate sequential transition: CONFIRMED → COOKING → READY → SERVING →
        // COMPLETED
        validateRoundStatusTransition(round.getStatus(), newStatus);

        round.setStatus(newStatus);

        StaffInfo staffInfo = (staffId != null) ? StaffInfo.builder().id(staffId).name(staffName).build() : null;

        if (staffId != null) {
            if (order.getRestaurantDetails() == null) {
                order.setRestaurantDetails(RestaurantDetails.builder().build());
            }
            order.getRestaurantDetails().setServerId(staffId);
        }

        // Cập nhật itemStatus và lưu vết nhân viên tương ứng
        // QUAN TRỌNG: Bỏ qua các món đã CANCELLED khi chuyển trạng thái hàng loạt
        switch (newStatus) {
            case COOKING -> {
                round.getItems().stream()
                        .filter(item -> item.getItemStatus() != ItemStatus.CANCELLED)
                        .forEach(item -> item.setItemStatus(ItemStatus.COOKING));
                round.setChef(staffInfo);
                round.setCookingAt(LocalDateTime.now());
            }
            case READY -> {
                round.getItems().stream()
                        .filter(item -> item.getItemStatus() != ItemStatus.CANCELLED)
                        .forEach(item -> item.setItemStatus(ItemStatus.READY));
                round.setReadyAt(LocalDateTime.now());
                if (orderEventProducer != null) {
                    if (order.getOrderType() == OrderType.DINE_IN) {
                        orderEventProducer.publishNotificationOrderReady(order);
                        // Thông báo cho khách hàng món đã nấu xong
                        orderEventProducer.publishNotificationToCustomer(order, "Món ăn đã sẵn sàng",
                                "Món ăn trong lượt " + roundId + " của bạn đã nấu xong và sắp được phục vụ.");
                    } else {
                        // Online order (DELIVERY/TAKEAWAY): notify both Receptionist and Waiter
                        orderEventProducer.publishNotificationOrderReadyForDelivery(order);
                        orderEventProducer.publishNotificationOrderReady(order);

                        // Thông báo cho khách hàng nếu là đơn Mang đi hoặc Giao hàng
                        orderEventProducer.publishNotificationToCustomer(order, "Món ăn đã sẵn sàng",
                                "Đơn hàng " + order.getOrderCode() + " của bạn đã chuẩn bị xong.");
                    }
                }
            }
            case SERVING -> {
                round.getItems().stream()
                        .filter(item -> item.getItemStatus() != ItemStatus.CANCELLED)
                        .forEach(item -> item.setItemStatus(ItemStatus.SERVED));
                round.setServedBy(staffInfo);
                round.setServingAt(LocalDateTime.now());
            }
            case COMPLETED -> {
                round.setCompletedAt(LocalDateTime.now());
            }
            case CANCELLED -> {
                // Bếp từ chối nấu: đánh dấu tất cả món trong lượt là CANCELLED
                round.getItems().forEach(item -> item.setItemStatus(ItemStatus.CANCELLED));
                round.setCancelledAt(LocalDateTime.now());
                if (staffName != null && !staffName.isBlank()) {
                    round.setCancelReason(staffName);
                }
            }
            default -> {
                /* CONFIRMED qua confirmRoundByServer */ }
        }

        // Đồng bộ orderStatus cho đơn online (DELIVERY/TAKEAWAY) theo round status
        if (order.getOrderType() != OrderType.DINE_IN) {
            OrderStatus syncedOrderStatus = switch (newStatus) {
                case COOKING -> OrderStatus.PREPARING;
                case READY -> OrderStatus.READY_FOR_DELIVERY;
                case SERVING -> OrderStatus.READY_AT_COUNTER; // Nhân viên mang từ bếp ra quầy
                case COMPLETED -> OrderStatus.READY_AT_COUNTER; // Đã tại quầy, chờ lễ tân xử lý tiếp
                default -> order.getOrderStatus(); // giữ nguyên
            };
            if (syncedOrderStatus != order.getOrderStatus()) {
                order.setOrderStatus(syncedOrderStatus);
                log.info("Online order {} status synced to {} via round {}", order.getOrderCode(), syncedOrderStatus,
                        roundId);
            }
        }

        order = orderRepository.save(order);
        log.info("Round {} of order {} updated to {} by staff {} ({})", roundId, order.getOrderCode(), status, staffId,
                staffName);

        if (order.getRestaurantDetails() != null && order.getRestaurantDetails().getTableId() != null) {
            broadcastOrderUpdate(order.getRestaurantDetails().getTableId(), order);
        }

        return toOrderResponse(order);
    }

    /**
     * Validate luồng chuyển trạng thái lượt (RoundStatus).
     * Flow hợp lệ: CONFIRMED → COOKING → READY → SERVING → COMPLETED
     */
    private void validateRoundStatusTransition(RoundStatus from, RoundStatus to) {
        boolean valid = switch (from) {
            case PENDING -> false; // PENDING phải qua confirmRoundByServer, không qua đây
            case CONFIRMED -> to == RoundStatus.COOKING || to == RoundStatus.CANCELLED;
            case COOKING -> to == RoundStatus.READY || to == RoundStatus.CANCELLED;
            case READY -> to == RoundStatus.SERVING;
            case SERVING -> to == RoundStatus.COMPLETED;
            case COMPLETED -> false;
            case CANCELLED -> false; // Đã hủy không thể chuyển tiếp
        };
        if (!valid) {
            throw new BadRequestException(
                    String.format("Invalid round status transition from %s to %s", from, to));
        }
    }

    /**
     * Đánh dấu đã hoàn tiền cho đơn hàng (dùng khi có món bị hủy trên đơn PAID).
     * Chỉ Admin/Lễ tân mới gọi endpoint này sau khi đã thực sự hoàn tiền cho khách.
     */
    public OrderResponse markRefundCompleted(String orderId, String staffNote) {
        Order order = getOrderOrThrow(orderId);

        RefundDetails refund = order.getRefundDetails();
        if (refund == null || "NONE".equals(refund.getRefundStatus())) {
            throw new BadRequestException("Order has no pending refund");
        }
        if ("COMPLETED".equals(refund.getRefundStatus())) {
            throw new BadRequestException("Refund has already been completed");
        }

        refund.setRefundStatus("COMPLETED");
        refund.setRefundedAt(LocalDateTime.now());
        refund.setRefundNote(staffNote != null ? staffNote : "Đã hoàn tiền");
        order.setRefundDetails(refund);

        order = orderRepository.save(order);
        log.info("Order {} refund marked as COMPLETED (amount={})", order.getOrderCode(), refund.getRefundAmount());
        return toOrderResponse(order);
    }

    // ===================== QUERY METHODS =====================

    public OrderResponse getOrderById(String orderId) {
        return toOrderResponse(getOrderOrThrow(orderId));
    }

    public OrderResponse getOrderByCode(String orderCode) {
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "orderCode", orderCode));
        return toOrderResponse(order);
    }

    public List<OrderResponse> getOrdersByCustomer(String customerId) {
        return orderRepository.findByCustomerUserId(customerId).stream()
                .map(this::toOrderResponse)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getOrdersByTable(String tableId) {
        return orderRepository.findByTableId(tableId).stream()
                .map(this::toOrderResponse)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getActiveOrdersByTable(String tableId) {
        return orderRepository.findByTableIdAndStatusNotIn(
                tableId, Arrays.asList(OrderStatus.COMPLETED, OrderStatus.CANCELLED)).stream()
                .map(this::toOrderResponse)
                .collect(Collectors.toList());
    }

    public OrderResponse getActiveDineInOrderForCustomer(String customerId) {
        return orderRepository.findByCustomerUserId(customerId).stream()
                .filter(o -> o.getOrderType() == OrderType.DINE_IN)
                .filter(o -> o.getOrderStatus() == OrderStatus.OPENING
                        || o.getOrderStatus() == OrderStatus.PAYMENT_WAITING)
                .findFirst()
                .map(this::toOrderResponse)
                .orElse(null);
    }

    public List<OrderResponse> getOrdersByStatus(OrderStatus status) {
        return orderRepository.findByOrderStatusOrderByCreatedAtAsc(status).stream()
                .map(this::toOrderResponse)
                .collect(Collectors.toList());
    }

    /**
     * Đơn chờ lễ tân xác nhận (cho Reception Dashboard)
     */
    public List<OrderResponse> getPendingReceptionOrders() {
        return getOrdersByStatus(OrderStatus.PENDING_RECEPTION);
    }

    /**
     * Tất cả đơn theo loại (DELIVERY / DINE_IN / TAKEAWAY)
     * Dùng cho trang Receptionist Order Website
     */
    public List<OrderResponse> getOrdersByType(OrderType orderType) {
        return orderRepository.findByOrderTypeOrderByCreatedAtDesc(orderType).stream()
                .map(this::toOrderResponse)
                .collect(Collectors.toList());
    }

    /**
     * Đơn cho bếp:
     * - Online (Delivery/Takeaway): OrderStatus = CONFIRMED_BY_RECEPTION hoặc
     * PREPARING
     * - Dine-in: lọc các đơn OPENING có ít nhất 1 lượt CONFIRMED hoặc COOKING
     */
    public List<OrderResponse> getKitchenOrders() {
        // Online orders
        List<Order> onlineOrders = orderRepository.findByOrderStatusInOrderByCreatedAtAsc(
                Arrays.asList(OrderStatus.CONFIRMED_BY_RECEPTION, OrderStatus.PREPARING));

        // Dine-in orders với lượt đang cần bếp xử lý
        List<Order> dineInOrders = orderRepository.findByOrderStatusOrderByCreatedAtAsc(OrderStatus.OPENING)
                .stream()
                .filter(o -> o.getOrderRounds() != null && o.getOrderRounds().stream()
                        .anyMatch(r -> r.getStatus() == RoundStatus.CONFIRMED
                                || r.getStatus() == RoundStatus.COOKING))
                .collect(Collectors.toList());

        List<Order> allKitchenOrders = new ArrayList<>();
        allKitchenOrders.addAll(onlineOrders);
        allKitchenOrders.addAll(dineInOrders);
        allKitchenOrders.sort(java.util.Comparator.comparing(Order::getCreatedAt,
                java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder())));

        return allKitchenOrders.stream()
                .map(this::toOrderResponse)
                .collect(Collectors.toList());
    }

    // ===================== HELPER METHODS =====================

    private Order getOrderOrThrow(String orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));
    }

    /**
     * Sinh mã đơn hàng: ORD-YYYYMMDD-X72
     */
    private String generateOrderCode() {
        String datePrefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        long todayCount = orderRepository.countByCreatedAtAfter(LocalDate.now().atStartOfDay()) + 1;
        return String.format("ORD-%s-%03d", datePrefix, todayCount);
    }

    /**
     * Build CustomerInfo từ user_cache hoặc request
     */
    private CustomerInfo buildCustomerInfo(String userId, String fallbackName) {
        return userCacheRepository.findById(userId)
                .map(uc -> CustomerInfo.builder()
                        .userId(userId)
                        .name(uc.getFullName() != null ? uc.getFullName() : fallbackName)
                        .phone(uc.getPhone())
                        .build())
                .orElse(CustomerInfo.builder()
                        .userId(userId)
                        .name(fallbackName)
                        .build());
    }

    /**
     * Validate status transition
     */
    private void validateStatusTransition(OrderStatus from, OrderStatus to) {
        boolean valid = switch (from) {
            case PENDING_RECEPTION -> to == OrderStatus.CONFIRMED_BY_RECEPTION || to == OrderStatus.CANCELLED;
            case CONFIRMED_BY_RECEPTION -> to == OrderStatus.PREPARING || to == OrderStatus.CANCELLED;
            case PREPARING -> to == OrderStatus.READY_FOR_DELIVERY || to == OrderStatus.CANCELLED;
            // Bếp xong → Nhân viên mang ra quầy (hoặc nhảy thẳng nếu cần)
            case READY_FOR_DELIVERY -> to == OrderStatus.READY_AT_COUNTER || to == OrderStatus.SHIPPING
                    || to == OrderStatus.PREPARING_FOR_DELIVERY || to == OrderStatus.COMPLETED;
            // Đã tại quầy → Lễ tân đóng gói / phân shipper / giao khách takeaway
            case READY_AT_COUNTER ->
                to == OrderStatus.PREPARING_FOR_DELIVERY || to == OrderStatus.SHIPPING || to == OrderStatus.COMPLETED;
            case PREPARING_FOR_DELIVERY -> to == OrderStatus.SHIPPING;
            case SHIPPING -> to == OrderStatus.DELIVERED;
            case DELIVERED -> to == OrderStatus.COMPLETED;
            case OPENING -> to == OrderStatus.PAYMENT_WAITING || to == OrderStatus.CANCELLED;
            case PAYMENT_WAITING -> to == OrderStatus.PAID;
            case PAID -> to == OrderStatus.CLOSED;
            case CLOSED -> false;
            case COMPLETED, CANCELLED -> false;
        };

        if (!valid) {
            throw new BadRequestException(
                    String.format("Invalid status transition from %s to %s", from, to));
        }
    }

    private List<CartItem> filterCartItems(Cart cart, List<String> selectedIds) {
        if (selectedIds != null && !selectedIds.isEmpty()) {
            List<CartItem> filtered = cart.getItems().stream()
                    .filter(item -> selectedIds.contains(item.getMenuItemId()))
                    .collect(Collectors.toList());
            if (filtered.isEmpty()) {
                throw new BadRequestException("Selected items not found in cart");
            }
            return filtered;
        }
        return cart.getItems();
    }

    private void cleanupCart(String customerId, List<String> selectedIds) {
        if (selectedIds != null && !selectedIds.isEmpty()) {
            cartService.removeItemsFromPersonalCart(customerId, selectedIds);
        } else {
            cartService.clearPersonalCart(customerId);
        }
    }

    private List<OrderItem> convertCartItemsToOrderItems(List<CartItem> cartItems) {
        return cartItems.stream()
                .map(this::convertCartItemToOrderItem)
                .collect(Collectors.toList());
    }

    private OrderItem convertCartItemToOrderItem(CartItem cartItem) {
        return OrderItem.builder()
                .menuItemId(cartItem.getMenuItemId())
                .name(cartItem.getName())
                .unitPrice(cartItem.getUnitPrice())
                .quantity(cartItem.getQuantity())
                .addedAt(cartItem.getAddedAt() != null ? cartItem.getAddedAt() : LocalDateTime.now())
                .build();
    }

    /**
     * Đồng bộ trạng thái từ shipping-service qua Kafka
     */
    public void handleShipmentUpdate(String orderId, String shippingStatus, String shipperId, String shipperName,
            String note) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null)
            return;

        OrderStatus newStatus = null;
        switch (shippingStatus) {
            case "ASSIGNING":
            case "PICKING_UP":
                // Do not change order status! Let the order pipeline dictate its own status.
                // We only sync the driver info below.
                break;
            case "SHIPPING":
                newStatus = OrderStatus.SHIPPING;
                break;
            case "DELIVERED":
                newStatus = OrderStatus.DELIVERED;
                break;
            case "FAILED":
                newStatus = OrderStatus.CANCELLED;
                break;
        }

        boolean statusChanged = (newStatus != null && order.getOrderStatus() != newStatus);

        // Cập nhật thông tin shipper nếu có
        if (order.getRestaurantDetails() == null) {
            order.setRestaurantDetails(RestaurantDetails.builder().build());
        }
        if (shipperId != null)
            order.getRestaurantDetails().setShipperId(shipperId);
        if (shipperName != null)
            order.getRestaurantDetails().setShipperName(shipperName);
        if (note != null)
            order.setNote(order.getNote() != null ? order.getNote() + " | " + note : note);

        if (statusChanged) {
            order.setOrderStatus(newStatus);
            // Khi COMPLETED hoặc DELIVERED → Bắn Kafka event hoàn thành
            if (newStatus == OrderStatus.COMPLETED || newStatus == OrderStatus.DELIVERED) {
                publishOrderCompletedEvent(order);
            }
        }

        order = orderRepository.save(order);
        log.info("Order {} synced from shipping-service {} -> newStatus={}, shipperId={}",
                order.getOrderCode(), shippingStatus, newStatus, shipperId);
    }

    private OrderResponse toOrderResponse(Order order) {
        // items: lấy từ orderRounds (flatten) — không còn dùng flat order.items
        List<OrderItemResponse> items = (order.getOrderRounds() != null)
                ? order.getOrderRounds().stream()
                        .filter(r -> r.getItems() != null)
                        .flatMap(r -> r.getItems().stream())
                        .map(this::toOrderItemResponse)
                        .collect(Collectors.toList())
                : List.of();

        return new OrderResponse(
                order.getId(),
                order.getOrderCode(),
                order.getSource(),
                order.getOrderType(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getOrderStatus(),
                order.getCustomer(),
                order.getRestaurantDetails(),
                order.getShippingDetails(),
                order.getOrderRounds(),
                items,
                order.getPricing(),
                order.getRefundDetails(),
                order.getNote(),
                order.getCreatedAt(),
                order.getUpdatedAt());
    }

    private OrderItemResponse toOrderItemResponse(OrderItem item) {
        return new OrderItemResponse(
                item.getMenuItemId(),
                item.getName(),
                item.getUnitPrice(),
                item.getQuantity(),
                item.getSubtotal(),
                item.getNote(),
                item.getItemStatus());
    }

    private void broadcastOrderUpdate(String tableId, Order order) {
        if (tableId == null)
            return;
        try {
            OrderResponse response = toOrderResponse(order);
            messagingTemplate.convertAndSend("/topic/orders/" + tableId, response);
        } catch (Exception e) {
            log.error("Failed to broadcast order update: {}", e.getMessage());
        }
    }

    private void publishOrderCreatedEvent(Order order) {
        if (orderEventProducer != null) {
            try {
                orderEventProducer.publishOrderCreated(order);
            } catch (Exception e) {
                log.error("Failed to publish order created event: {}", e.getMessage());
            }
        }
    }

    private void publishOrderCompletedEvent(Order order) {
        if (orderEventProducer != null) {
            try {
                orderEventProducer.publishOrderCompleted(order);
            } catch (Exception e) {
                log.error("Failed to publish order completed event: {}", e.getMessage());
            }
        }
    }

    /**
     * Kiểm tra khách hàng đã mua món ăn này và thanh toán xong chưa.
     */
    public boolean hasUserPurchasedItem(String userId, String menuItemId) {
        return orderRepository.existsByCustomerUserIdAndPaidItem(userId, menuItemId);
    }

    // ===================== THỐNG KÊ MÓN YÊU THÍCH =====================
    /**
     * Lấy danh sách tất cả các món ăn mà khách hàng này đã từng đặt kèm số lượng
     * tích lũy.
     */
    public List<FavoriteItemDto> getFavoriteItems(String customerId) {
        if (customerId == null || customerId.isEmpty()) {
            return new ArrayList<>();
        }

        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("customer.userId").is(customerId)
                        .and("order_status").in(OrderStatus.PAID, OrderStatus.COMPLETED, OrderStatus.DELIVERED,
                                OrderStatus.CLOSED, OrderStatus.SHIPPING)),
                Aggregation.unwind("order_rounds"),
                Aggregation.unwind("order_rounds.items"),
                Aggregation.group("order_rounds.items.menuItemId")
                        .sum("order_rounds.items.quantity").as("totalQuantity"),
                Aggregation.project("totalQuantity")
                        .and("_id").as("menuItemId")
                        .andExclude("_id"),
                Aggregation.sort(Sort.Direction.DESC, "totalQuantity"));

        AggregationResults<FavoriteItemDto> results = mongoTemplate.aggregate(aggregation, "orders",
                FavoriteItemDto.class);
        return results.getMappedResults();
    }
}
