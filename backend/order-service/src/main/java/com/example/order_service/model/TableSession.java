package com.example.order_service.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

/**
 * Model cho Table Session (lưu trong Redis)
 * Quản lý phiên ngồi tại bàn với mô hình Table Host
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TableSession implements Serializable {
    
    private static final long serialVersionUID = 1L;
    
    /**
     * ID của bàn
     */
    private String tableId;
    
    /**
     * Tên bàn để hiển thị
     */
    private String tableName;
    
    /**
     * User ID của chủ bàn (Host) - người có quyền commit order
     */
    private String hostId;
    
    /**
     * Tên của Host để hiển thị
     */
    private String hostName;
    
    /**
     * Mã PIN 4 số để tham gia session
     */
    private String sessionPin;
    
    /**
     * Danh sách User ID của thành viên (bao gồm cả Host)
     */
    @Builder.Default
    private Set<String> memberIds = new HashSet<>();
    
    /**
     * Danh sách tên thành viên để hiển thị
     */
    @Builder.Default
    private Set<String> memberNames = new HashSet<>();
    
    /**
     * Trạng thái hoạt động của session
     */
    @Builder.Default
    private boolean isActive = true;
    
    /**
     * Thời gian tạo session
     */
    private LocalDateTime createdAt;
    
    /**
     * Thời gian hết hạn
     */
    private LocalDateTime expiresAt;
    
    /**
     * QR Token để verify (từ Table Service)
     */
    private String qrToken;
    
    /**
     * Kiểm tra user có phải Host không
     */
    public boolean isHost(String userId) {
        return hostId != null && hostId.equals(userId);
    }
    
    /**
     * Kiểm tra user có trong session không
     */
    public boolean isMember(String userId) {
        return memberIds != null && memberIds.contains(userId);
    }
    
    /**
     * Thêm thành viên vào session
     */
    public void addMember(String userId, String userName) {
        if (memberIds == null) {
            memberIds = new HashSet<>();
        }
        if (memberNames == null) {
            memberNames = new HashSet<>();
        }
        memberIds.add(userId);
        if (userName != null) {
            memberNames.add(userName);
        }
    }
    
    /**
     * Xóa thành viên khỏi session
     */
    public void removeMember(String userId, String userName) {
        if (memberIds != null) {
            memberIds.remove(userId);
        }
        if (memberNames != null && userName != null) {
            memberNames.remove(userName);
        }
    }
}
