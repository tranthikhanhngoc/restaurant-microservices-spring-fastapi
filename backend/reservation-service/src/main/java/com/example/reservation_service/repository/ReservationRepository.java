package com.example.reservation_service.repository;

import com.example.reservation_service.entity.Reservation;
import com.example.reservation_service.entity.enums.ReservationStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReservationRepository extends MongoRepository<Reservation, String> {
    
    List<Reservation> findByReservationDate(LocalDate date);

    List<Reservation> findByStatus(ReservationStatus status);

    List<Reservation> findByCustomerId(String customerId);

    List<Reservation> findByTableId(String tableId);

    @Query("{ 'reservation_date': ?0, 'status': { $ne: 'CANCELLED' } }")
    List<Reservation> findActiveReservationsByDate(LocalDate date);

    // ĐÃ SỬA: Tìm các đặt bàn trùng thời gian (Dùng LocalDateTime cho phép khách đặt xuyên đêm)
    // Điều kiện:
    // 1. Cùng table_id
    // 2. status != CANCELLED
    // 3. (startTime cũ < endTime mới) AND (endTime cũ > startTime mới)
    @Query("{ 'table_id': ?0, 'status': { $ne: 'CANCELLED' }, 'start_time': { $lt: ?2 }, 'end_time': { $gt: ?1 } }")
    List<Reservation> findConflictingReservations(
            String tableId, 
            LocalDateTime newStartTime, // Tương ứng với tham số ?1
            LocalDateTime newEndTime    // Tương ứng với tham số ?2
    );

    Long countByHandledByStaffIdAndStatusAndUpdatedAtBetween(
            String staffId, ReservationStatus status, LocalDateTime start, LocalDateTime end);
}