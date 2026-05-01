package com.example.order_service.repository;

import com.example.order_service.entity.Order;
import com.example.order_service.entity.enums.OrderStatus;
import com.example.order_service.entity.enums.OrderType;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository cho Order entity (Cấu trúc mới với embedded sub-docs)
 */
@Repository
public interface OrderRepository extends MongoRepository<Order, String> {
    
    /**
     * Tìm đơn hàng theo mã đơn
     */
    Optional<Order> findByOrderCode(String orderCode);
    
    /**
     * Tìm tất cả đơn của một khách hàng (query embedded field customer.userId)
     */
    @Query("{ 'customer.userId': ?0 }")
    List<Order> findByCustomerUserId(String userId);
    
    /**
     * Tìm đơn theo bàn (query embedded field restaurantDetails.tableId)
     */
    @Query("{ 'restaurant_details.tableId': ?0 }")
    List<Order> findByTableId(String tableId);
    
    /**
     * Tìm đơn đang active tại bàn (chưa completed/cancelled)
     */
    @Query("{ 'restaurant_details.tableId': ?0, 'order_status': { $nin: ?1 } }")
    List<Order> findByTableIdAndStatusNotIn(String tableId, List<OrderStatus> excludeStatuses);
    
    /**
     * Tìm đơn DINE_IN đang OPENING của một bàn cụ thể (dùng khi khách đặt lượt mới)
     */
    @Query("{ 'restaurant_details.tableId': ?0, 'order_status': ?1 }")
    Optional<Order> findByTableIdAndOrderStatus(String tableId, OrderStatus status);
    
    /**
     * Tìm đơn theo trạng thái
     */
    List<Order> findByOrderStatusOrderByCreatedAtAsc(OrderStatus orderStatus);
    
    /**
     * Tìm đơn theo nhiều trạng thái
     */
    List<Order> findByOrderStatusInOrderByCreatedAtAsc(List<OrderStatus> statuses);
    
    /**
     * Tìm đơn theo loại
     */
    List<Order> findByOrderTypeOrderByCreatedAtDesc(OrderType orderType);
    
    /**
     * Tìm đơn được tạo trong khoảng thời gian
     */
    List<Order> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime start, LocalDateTime end);
    
    /**
     * Đếm đơn theo trạng thái
     */
    long countByOrderStatus(OrderStatus orderStatus);
    
    /**
     * Đếm đơn hôm nay (dùng cho sinh mã đơn)
     */
    long countByCreatedAtAfter(LocalDateTime after);

    /**
     * Tìm đơn theo trạng thái có updatedAt trước mốc thời gian (cho auto-complete scheduler)
     */
    List<Order> findByOrderStatusAndUpdatedAtBefore(OrderStatus status, LocalDateTime before);

    /**
     * Kiểm tra xem khách hàng đã mua và thanh toán cho một món ăn cụ thể chưa.
     * Kiểm tra ở chế độ embedded nested trong orderRounds.
     */
    @Query(value = "{ 'customer.userId': ?0, 'order_rounds.items.menuItemId': ?1, '$or': [ { 'payment_status': 'PAID' }, { 'order_status': { '$in': ['PAID', 'COMPLETED', 'CLOSED', 'DELIVERED'] } } ] }", exists = true)
    boolean existsByCustomerUserIdAndPaidItem(String userId, String menuItemId);
}
