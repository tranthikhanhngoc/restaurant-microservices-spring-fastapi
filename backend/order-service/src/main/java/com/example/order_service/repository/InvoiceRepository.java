package com.example.order_service.repository;

import com.example.order_service.entity.Invoice;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends MongoRepository<Invoice, String> {

    Optional<Invoice> findByOrderId(String orderId);

    /** Lấy danh sách invoice theo danh sách orderId (dùng khi cần lịch sử theo khách) */
    List<Invoice> findByOrderIdIn(List<String> orderIds);

    boolean existsByOrderId(String orderId);
}
