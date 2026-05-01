package com.example.table_service.exception;

/**
 * Exception ném ra khi cố gắng tạo/cập nhật dữ liệu trùng lặp
 * Ví dụ: tên khu vực đã tồn tại
 */
public class DuplicateResourceException extends RuntimeException {
    
    public DuplicateResourceException(String message) {
        super(message);
    }
    
    public DuplicateResourceException(String message, Throwable cause) {
        super(message, cause);
    }
}
