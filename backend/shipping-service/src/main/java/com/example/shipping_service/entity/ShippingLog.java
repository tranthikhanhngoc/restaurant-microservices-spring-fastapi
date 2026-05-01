package com.example.shipping_service.entity;

import com.example.shipping_service.entity.enums.ShippingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
/**
 * Entity Cuốn sổ nhật ký - Lưu vết thay đổi trạng thái
 * Collection: shipping_logs
 */
@Document(collection = "shipping_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShippingLog {
    
    @Id
    private String id;
    
    @Indexed
    private String shippingId;    // Khóa ngoại trỏ về _id của shippings
    
    @Builder.Default
    private List<LogEntry> logs = new ArrayList<>();
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LogEntry {
        private ShippingStatus status; // Trạng thái tại thời điểm log
        private String note;          // Giải trình
        private LocalDateTime loggedAt; // Thời gian xảy ra
    }
}
