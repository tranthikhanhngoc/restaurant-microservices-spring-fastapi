package com.example.auth_service.entity;

// Giúp kết nối Java với cơ sở dữ liệu MongoDB.
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;


// Công cụ giúp code ngắn gọn.  
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data //Tự động tạo Getter, Setter, toString, equals, hashCode
@Builder //Cung cấp Builder pattern để tạo đối tượng
@NoArgsConstructor //Tạo constructor không tham số (bắt buộc cho MongoDB/Hibernate)
@AllArgsConstructor //Tạo constructor với tất cả các tham số
@Document(collection = "user_profiles") // Ánh xạ class này tới collection "user_profiles" trong MongoDB
public class UserProfile {
    @Id
    private String id;

    @Field("user_id")
    @Indexed(unique = true) // Đảm bảo userId là duy nhất trong collection
    private String userId;

    @Field("avatar_url")
    private String avatarUrl;

    // chỗ này tui thêm để làm hạng thành viên
    @Field("total_spent")
    @Builder.Default
    private Double totalSpent = 0.0;

    @Field("current_tier")
    @Builder.Default
    private String currentTier = "BRONZE";
}
