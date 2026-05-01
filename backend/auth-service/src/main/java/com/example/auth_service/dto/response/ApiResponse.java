package com.example.auth_service.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Lớp Generic dùng để chuẩn hóa cấu trúc phản hồi từ API (Wrapper)
 */
@Data // Tự động tạo Getter, Setter, toString...
@Builder // Hỗ trợ khởi tạo đối tượng linh hoạt
@NoArgsConstructor // Tạo constructor không tham số
@AllArgsConstructor // Tạo constructor đầy đủ tham số
@JsonInclude(JsonInclude.Include.NON_NULL) // Chỉ gửi các trường có dữ liệu (không null) về cho Client
public class ApiResponse<T> {

    // Trạng thái của yêu cầu: true (thành công) hoặc false (thất bại)
    private boolean success;
    
    // Thông báo đi kèm (Ví dụ: "Đăng nhập thành công" hoặc "Mật khẩu sai")
    private String message;
    
    // Dữ liệu thực tế trả về (Generic T có thể là UserDTO, AuthResponse, hoặc List...)
    private T data;

    /**
     * Phương thức tĩnh để tạo phản hồi thành công chỉ có dữ liệu
     */
    public static <T> ApiResponse<T> success(T data) {
        return ApiResponse.<T>builder()
                .success(true)
                .data(data)
                .build();
    }

    /**
     * Phương thức tĩnh để tạo phản hồi thành công bao gồm cả thông báo và dữ liệu
     */
    public static <T> ApiResponse<T> success(String message, T data) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .build();
    }

    /**
     * Phương thức tĩnh để tạo phản hồi lỗi
     * (Thường dùng cho các trường hợp Business Logic bị sai)
     */
    public static <T> ApiResponse<T> error(String message) {
        return ApiResponse.<T>builder()
                .success(false)
                .message(message)
                .build();
    }
}