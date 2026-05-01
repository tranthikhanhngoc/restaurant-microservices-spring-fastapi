package com.example.order_service.repository;

import com.example.order_service.entity.CartDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository cho collection `carts` trong MongoDB.
 * Đây là "nguồn sự thật" (source of truth) cho dữ liệu giỏ hàng.
 * Redis chỉ là cache đọc nhanh bên trên lớp này.
 */
@Repository
public interface CartRepository extends MongoRepository<CartDocument, String> {

    /**
     * Tìm giỏ hàng theo cartKey (= userId)
     */
    Optional<CartDocument> findFirstByCartKey(String cartKey);

    /**
     * Xóa giỏ hàng theo cartKey (dùng khi commit order)
     */
    void deleteByCartKey(String cartKey);
}
