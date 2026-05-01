package com.example.auth_service.entity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

// Import các annotation hỗ trợ từ Spring Data và Security
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

// Import thư viện Lombok giúp giảm thiểu code thừa
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data 
@Builder 
@NoArgsConstructor 
@AllArgsConstructor 
@Document(collection = "users") 
public class User implements UserDetails { 

    @Id 
    private String id;

    @Indexed(unique = true)
    @Field("clerk_id")
    private String clerkId;
    
    @Indexed(unique = true) 
    private String username;

    @Field("password_hash") 
    private String passwordHash; // Nếu dùng Clerk hoàn toàn, trường này có thể null

    @Indexed(unique = true) 
    private String email;

    private List<Role> role; 

    // --- MỚI THÊM: THÔNG TIN LIÊN HỆ ---
    
    @Field("phone_number")
    private String phoneNumber; // SĐT liên hệ/giao hàng

    @Field("addresses")
    @Builder.Default // Khởi tạo list rỗng mặc định để tránh NullPointerException
    private List<Address> addresses = new ArrayList<>();

    // ------------------------------------

    @Field("is_active")
    @Builder.Default 
    private Boolean isActive = true; 

    @Field("mfa_secret")
    private String mfaSecret; 

    @Field("created_at")
    @CreatedDate 
    private LocalDateTime createdAt;

    @Field("updated_at")
    @LastModifiedDate 
    private LocalDateTime upDateTime;

    // --- CLASS CON ĐỂ LƯU CẤU TRÚC ĐỊA CHỈ ---
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Address {
        private String id;           // ID riêng cho từng địa chỉ (để Frontend dễ xóa/sửa)
        private String recipientName;// Tên người nhận (VD: Anh A, Chị B)
        private String phoneNumber;  // SĐT người nhận (có thể khác SĐT chính)
        private String street;       // Số nhà, tên đường
        private String ward;         // Phường/Xã
        private String district;     // Quận/Huyện
        private String city;         // Tỉnh/Thành phố
        
        @Field("is_default")
        private Boolean isDefault;   // Có phải địa chỉ mặc định không?
    }

    // --- CÁC PHƯƠNG THỨC CỦA INTERFACE USERDETAILS ---

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        if (role == null) return new ArrayList<>(); // Tránh lỗi null nếu chưa có role
        return role.stream()
                .map(r -> new SimpleGrantedAuthority("ROLE_" + r.name()))
                .collect(Collectors.toList());
    }

    @Override
    public String getPassword() {
        return this.passwordHash;
    }

    @Override
    public String getUsername() {
        return this.username; 
    }

    @Override
    public boolean isAccountNonExpired() {
        return true; 
    }

    @Override
    public boolean isAccountNonLocked() {
        return isActive != null && isActive;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true; 
    }

    @Override
    public boolean isEnabled() {
        return isActive != null && isActive;
    }
}