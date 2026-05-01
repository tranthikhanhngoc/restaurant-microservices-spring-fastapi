package com.example.reservation_service.service;

import lombok.extern.slf4j.Slf4j;

import com.example.reservation_service.dto.request.CreateReservationRequest;
import com.example.reservation_service.dto.request.UpdateReservationRequest;
import com.example.reservation_service.dto.response.ReservationResponse;
import com.example.reservation_service.dto.response.TableResponse;
import com.example.reservation_service.entity.Reservation;
import com.example.reservation_service.entity.enums.ReservationStatus;
import com.example.reservation_service.entity.enums.TableStatus;
import com.example.reservation_service.exception.ReservationConflictException;
import com.example.reservation_service.exception.ResourceNotFoundException;
import com.example.reservation_service.exception.TableNotAvailableException;
import com.example.reservation_service.repository.ReservationRepository;
import com.example.reservation_service.entity.PreOrderItem;
import com.example.reservation_service.dto.request.PreOrderItemRequest;
import com.example.reservation_service.service.OrderClientService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.reservation_service.event.NotificationEvent;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReservationService {
    private final ReservationRepository reservationRepository;
    private final TableClientService tableClientService;
    private final ReservationNotificationService notificationService;
    private final OrderClientService orderClientService;

    public List<ReservationResponse> getAllReservations() {
        return reservationRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public ReservationResponse getReservationById(String id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id: " + id));
        return mapToResponse(reservation);
    }

    public List<ReservationResponse> getReservationsByDate(LocalDate date) {
        return reservationRepository.findByReservationDate(date).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<ReservationResponse> getReservationsByStatus(ReservationStatus status) {
        return reservationRepository.findByStatus(status).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<ReservationResponse> getReservationsByCustomerId(String customerId) {
        return reservationRepository.findByCustomerId(customerId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<ReservationResponse> getReservationsByTableId(String tableId) {
        return reservationRepository.findByTableId(tableId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<TableResponse> getAvailableTables(LocalDate date, LocalTime time) {
        // 1. Lấy tất cả bàn từ table-service
        List<TableResponse> allTables = tableClientService.getAllTables();

        // 2. Xác định khung giờ kiểm tra (mặc định 2 tiếng)
        LocalDateTime checkStart = LocalDateTime.of(date, time);
        LocalDateTime checkEnd = checkStart.plusHours(2);

        // 3. Lấy tất cả đặt bàn chưa bị hủy trong ngày đó
        List<Reservation> activeReservations = reservationRepository.findActiveReservationsByDate(date);

        // 4. Lọc bàn
        return allTables.stream().filter(table -> {
            // Không lấy bàn đã bị xóa (isActive=false)
            if (!table.isActive())
                return false;

            // Nếu kiểm tra cho thời điểm hiện tại/gần đây, check trạng thái vật lý
            // Tránh trường hợp bàn đang Dọn dẹp (DIRTY)
            if (table.getStatus().name().equals("DIRTY")) {
                // Chỉ chặn nếu giờ đặt là ngay lúc này (trong vòng 30p tới)
                if (checkStart.isBefore(LocalDateTime.now().plusMinutes(30))) {
                    return false;
                }
            }

            // Check Occupancy (Khách ngồi vãng lai quét QR)
            if (table.getOccupiedUntil() != null) {
                // Nếu giờ đặt bàn (checkStart) TRƯỚC khi khách cũ trả bàn -> Bận
                if (checkStart.isBefore(table.getOccupiedUntil().plusMinutes(15))) { // Thêm 15p dọn dẹp
                    return false;
                }
            }

            // Check Reservation Conflict (Lịch đặt bàn trùng lặp)
            boolean hasConflict = activeReservations.stream().anyMatch(res -> res.getTableId().equals(table.getId()) &&
                    res.getStartTime().isBefore(checkEnd) &&
                    res.getEndTime().isAfter(checkStart));

            return !hasConflict;
        }).collect(Collectors.toList());
    }

    @Transactional
    public ReservationResponse createReservation(CreateReservationRequest request) {
        TableResponse table = tableClientService.getTableById(request.getTableId());

        if (table == null) {
            throw new ResourceNotFoundException("Table not found with id: " + request.getTableId());
        }

        // Ưu tiên lấy endTime từ Frontend gửi lên, nếu null thì tự tính bằng startTime
        // + 2 tiếng
        LocalDateTime endTime = request.getEndTime() != null
                ? request.getEndTime()
                : request.getStartTime().plusHours(2);

        // Đã sửa lại hàm gọi DB: Chỉ truyền tableId, startTime và endTime (kiểu
        // LocalDateTime)
        List<Reservation> conflicts = reservationRepository.findConflictingReservations(
                request.getTableId(),
                request.getStartTime(),
                endTime);

        if (!conflicts.isEmpty()) {
            throw new ReservationConflictException("Table is already reserved for this time slot.");
        }

        boolean hasPreOrder = request.getPreOrderItems() != null && !request.getPreOrderItems().isEmpty();
        List<PreOrderItem> preOrderItems = new java.util.ArrayList<>();
        if (hasPreOrder) {
            preOrderItems = request.getPreOrderItems().stream()
                    .map(item -> PreOrderItem.builder()
                            .menuItemId(item.getMenuItemId())
                            .menuItemName(item.getMenuItemName())
                            .quantity(item.getQuantity())
                            .build())
                    .collect(Collectors.toList());
        }

        Reservation reservation = Reservation.builder()
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .customerEmail(request.getCustomerEmail())
                .customerId(request.getCustomerId())
                .tableId(request.getTableId())
                .tableName(table.getName())
                .areaId(table.getAreaId())
                .areaName(table.getAreaName())
                .guestCount(request.getGuestCount())
                .reservationDate(request.getReservationDate())
                .startTime(request.getStartTime())
                .endTime(endTime)
                .status(ReservationStatus.PENDING)
                .specialRequests(request.getSpecialRequests())
                .preOrderItems(preOrderItems)
                .hasPreOrder(hasPreOrder)
                .build();

        Reservation saved = reservationRepository.save(reservation);

        try {
            tableClientService.updateTableStatus(request.getTableId(), TableStatus.RESERVED);
        } catch (Exception e) {
            // Non-fatal: table status update failure should not rollback the reservation
        }

        ReservationResponse response = mapToResponse(saved);

        // Gửi thông báo bất đồng bộ (Async) - Luồng HTTP trả về ngay lập tức
        notificationService.sendAsyncNotifications(response);

        return response;
    }

    @Transactional
    public ReservationResponse updateReservation(String id, UpdateReservationRequest request) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        // 1. Kiểm tra quy tắc 4 tiếng (Chỉ áp dụng cho khách hàng, Admin có thể bỏ qua
        // nếu cần)
        // Ở đây mặc định áp dụng cho tất cả yêu cầu sửa qua API này
        if (LocalDateTime.now().plusHours(4).isAfter(reservation.getStartTime())) {
            throw new IllegalStateException("Chỉ có thể chỉnh sửa đặt bàn trước giờ hẹn ít nhất 4 tiếng.");
        }

        boolean timeChanged = (request.getStartTime() != null
                && !request.getStartTime().equals(reservation.getStartTime()));
        boolean tableChanged = (request.getTableId() != null && !request.getTableId().equals(reservation.getTableId()));

        // 2. Xử lý đổi bàn hoặc đổi giờ
        if (timeChanged || tableChanged) {
            String targetTableId = tableChanged ? request.getTableId() : reservation.getTableId();
            LocalDateTime targetStartTime = timeChanged ? request.getStartTime() : reservation.getStartTime();
            LocalDateTime targetEndTime = request.getEndTime() != null ? request.getEndTime()
                    : targetStartTime.plusHours(2);

            // Kiểm tra xung đột cho bàn mới/giờ mới
            List<Reservation> conflicts = reservationRepository.findConflictingReservations(targetTableId,
                    targetStartTime, targetEndTime);
            // Loại bỏ chính nó khỏi danh sách xung đột
            conflicts = conflicts.stream().filter(c -> !c.getId().equals(id)).collect(Collectors.toList());

            if (!conflicts.isEmpty()) {
                throw new ReservationConflictException("Bàn đã có người đặt trong khung giờ này.");
            }

            if (tableChanged) {
                // Cập nhật thông tin bàn mới
                TableResponse table = tableClientService.getTableById(request.getTableId());
                reservation.setTableId(table.getId());
                reservation.setTableName(table.getName());
                reservation.setAreaId(table.getAreaId());
                reservation.setAreaName(table.getAreaName());

                // Sync status: Bàn cũ -> AVAILABLE, Bàn mới -> RESERVED
                try {
                    tableClientService.updateTableStatus(reservation.getTableId(), TableStatus.AVAILABLE); // ID cũ
                    tableClientService.updateTableStatus(table.getId(), TableStatus.RESERVED); // ID mới
                } catch (Exception e) {
                }
            }

            if (timeChanged) {
                reservation.setStartTime(targetStartTime);
                reservation.setEndTime(targetEndTime);
            }
        }

        if (request.getCustomerName() != null)
            reservation.setCustomerName(request.getCustomerName());
        if (request.getCustomerPhone() != null)
            reservation.setCustomerPhone(request.getCustomerPhone());
        if (request.getCustomerEmail() != null)
            reservation.setCustomerEmail(request.getCustomerEmail());
        if (request.getGuestCount() != null)
            reservation.setGuestCount(request.getGuestCount());
        if (request.getSpecialRequests() != null)
            reservation.setSpecialRequests(request.getSpecialRequests());
        if (request.getReservationDate() != null)
            reservation.setReservationDate(request.getReservationDate());

        // 3. Xử lý preOrderItems
        if (request.getPreOrderItems() != null) {
            // Kiểm tra quy định 2 tiếng cho việc thêm sửa món đặt trước
            if (LocalDateTime.now().plusHours(2).isAfter(reservation.getStartTime())) {
                throw new IllegalStateException(
                        "Chỉ có thể chỉnh sửa/thêm món đặt trước trước giờ hẹn ít nhất 2 tiếng.");
            }

            boolean hasPreOrder = !request.getPreOrderItems().isEmpty();
            reservation.setHasPreOrder(hasPreOrder);

            List<PreOrderItem> updatedItems = request.getPreOrderItems().stream()
                    .map(item -> PreOrderItem.builder()
                            .menuItemId(item.getMenuItemId())
                            .menuItemName(item.getMenuItemName())
                            .quantity(item.getQuantity())
                            .build())
                    .collect(Collectors.toList());

            reservation.setPreOrderItems(updatedItems);
        }

        Reservation saved = reservationRepository.save(reservation);
        ReservationResponse response = mapToResponse(saved);

        // Async Notification
        notificationService.sendAsyncNotifications(response);

        return response;
    }

    public ReservationResponse updateStatus(String id, ReservationStatus status, String staffId) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));
        if (status == ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Vui lòng sử dụng chức năng Hủy đặt bàn riêng biệt để cung cấp lý do hủy.");
        }
        reservation.setStatus(status);
        if (staffId != null) {
            reservation.setHandledByStaffId(staffId);
        }

        if (status == ReservationStatus.COMPLETED) {
            // FIX: Khi khách đến, gọi connectTable để chuyển trạng thái sang OCCUPIED và
            // tạo Order qua Kafka
            if (reservation.isHasPreOrder()) {
                try {
                    orderClientService.createDineInWithPreOrder(reservation);
                    tableClientService.updateTableStatus(reservation.getTableId(), TableStatus.OCCUPIED);
                } catch (Exception e) {
                    log.error("Failed to create pre-order order for reservation {} on check-in", reservation.getId(), e);
                    throw new IllegalStateException(
                            "Check-in thất bại do không tạo được đơn pre-order cho phía phục vụ. Vui lòng thử lại.");
                }
            } else {
                try {
                    TableResponse table = tableClientService.getTableById(reservation.getTableId());
                    if (table != null && table.getQrCodeToken() != null) {
                        tableClientService.connectTable(
                                reservation.getTableId(),
                                table.getQrCodeToken(),
                                reservation.getCustomerId(),
                                reservation.getCustomerName());
                    }
                } catch (Exception e) {
                    // Non-fatal: Nếu lỗi kết nối bàn, vẫn cho phép đổi trạng thái đặt bàn
                    System.err.println("Error connecting table on check-in: " + e.getMessage());
                }
            }
        }

        Reservation saved = reservationRepository.save(reservation);
        ReservationResponse response = mapToResponse(saved);

        // Async Notification
        notificationService.sendAsyncNotifications(response);

        return response;
    }

    public ReservationResponse cancelReservation(String id, String reason, String staffId) {
        if (reason == null || reason.trim().isEmpty()) {
            throw new IllegalStateException("Lý do hủy bàn là bắt buộc.");
        }

        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));
        reservation.setStatus(ReservationStatus.CANCELLED);
        reservation.setCancelledAt(LocalDateTime.now());
        reservation.setCancelReason(reason);
        if (staffId != null) {
            reservation.setHandledByStaffId(staffId);
        }

        tableClientService.updateTableStatus(reservation.getTableId(), TableStatus.AVAILABLE);

        Reservation saved = reservationRepository.save(reservation);
        ReservationResponse response = mapToResponse(saved);

        // Async Notification
        notificationService.sendAsyncNotifications(response);
        notificationService.sendAsyncCancelNotification(response);

        return response;
    }

    public Long getCheckInCountForStaff(String staffId, LocalDateTime startDate, LocalDateTime endDate) {
        return reservationRepository.countByHandledByStaffIdAndStatusAndUpdatedAtBetween(
                staffId, ReservationStatus.COMPLETED, startDate, endDate);
    }

    public List<TableResponse> getAggregatedTableStatus() {
        log.info("Aggregating table status from multiple services");
        
        // 1. Lấy tất cả bàn từ table-service
        List<TableResponse> allTables = tableClientService.getAllTables();
        
        // 2. Lấy đơn hàng đang hoạt động từ order-service
        List<OrderClientService.OrderLite> openingOrders = orderClientService.getActiveOrders();
        List<OrderClientService.OrderLite> waitingOrders = orderClientService.getPaymentWaitingOrders();
        
        // Map tableId -> OrderStatus
        Map<String, String> occupiedTableMap = new java.util.HashMap<>();
        openingOrders.forEach(o -> {
            if (o.getRestaurantDetails() != null && o.getRestaurantDetails().getTableId() != null) {
                occupiedTableMap.put(o.getRestaurantDetails().getTableId(), "OCCUPIED");
            }
        });
        waitingOrders.forEach(o -> {
            if (o.getRestaurantDetails() != null && o.getRestaurantDetails().getTableId() != null) {
                occupiedTableMap.put(o.getRestaurantDetails().getTableId(), "OCCUPIED");
            }
        });

        // 3. Lấy đặt bàn hôm nay
        List<Reservation> todayReservations = reservationRepository.findByReservationDate(LocalDate.now()).stream()
                .filter(r -> r.getStatus() != ReservationStatus.CANCELLED && r.getStatus() != ReservationStatus.COMPLETED)
                .collect(Collectors.toList());

        LocalDateTime now = LocalDateTime.now();
        // Một bàn được coi là RESERVED nếu có lịch đặt trong 60 phút tới
        LocalDateTime threshold = now.plusMinutes(60);

        // 4. Tổng hợp
        allTables.forEach(table -> {
            // Thứ tự ưu tiên 1: Đang có khách ngồi (Occupied)
            if (occupiedTableMap.containsKey(table.getId())) {
                table.setStatus(TableStatus.OCCUPIED);
            } 
            // Thứ tự ưu tiên 2: Có lịch đặt sắp đến (Reserved)
            else {
                boolean isReserved = todayReservations.stream()
                        .anyMatch(r -> r.getTableId().equals(table.getId()) && 
                                       r.getStartTime().isBefore(threshold) && 
                                       r.getEndTime().isAfter(now));
                
                if (isReserved) {
                    table.setStatus(TableStatus.RESERVED);
                } else if (table.getStatus().name().equals("DIRTY")) {
                    table.setStatus(TableStatus.DIRTY);
                } else {
                    table.setStatus(TableStatus.AVAILABLE);
                }
            }
        });

        return allTables;
    }

    private ReservationResponse mapToResponse(Reservation reservation) {
        return ReservationResponse.builder()
                .id(reservation.getId())
                .customerName(reservation.getCustomerName())
                .customerPhone(reservation.getCustomerPhone())
                .customerEmail(reservation.getCustomerEmail())
                .customerId(reservation.getCustomerId())
                .tableId(reservation.getTableId())
                .tableName(reservation.getTableName())
                .areaId(reservation.getAreaId())
                .areaName(reservation.getAreaName())
                .guestCount(reservation.getGuestCount())
                .reservationDate(reservation.getReservationDate())
                .startTime(reservation.getStartTime())
                .endTime(reservation.getEndTime())
                .status(reservation.getStatus())
                .specialRequests(reservation.getSpecialRequests())
                .preOrderItems(reservation.getPreOrderItems())
                .hasPreOrder(reservation.isHasPreOrder())
                .createdAt(reservation.getCreatedAt())
                .updatedAt(reservation.getUpdatedAt())
                .cancelledAt(reservation.getCancelledAt())
                .cancelReason(reservation.getCancelReason())
                .build();
    }
}
