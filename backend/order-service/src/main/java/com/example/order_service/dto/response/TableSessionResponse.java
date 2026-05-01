package com.example.order_service.dto.response;

import java.time.LocalDateTime;
import java.util.Set;

/**
 * Response cho Table Session
 */
public record TableSessionResponse(
    String tableId,
    String tableName,
    String sessionPin,      // Chỉ trả về cho Host
    boolean isHost,
    String hostName,
    Set<String> memberNames,
    boolean isActive,
    LocalDateTime createdAt,
    LocalDateTime expiresAt
) {
    /**
     * Tạo response cho Host (có hiển thị PIN)
     */
    public static TableSessionResponse forHost(
            String tableId, String tableName, String sessionPin, 
            String hostName, Set<String> memberNames, 
            LocalDateTime createdAt, LocalDateTime expiresAt) {
        return new TableSessionResponse(
                tableId, tableName, sessionPin, true, hostName, 
                memberNames, true, createdAt, expiresAt);
    }
    
    /**
     * Tạo response cho Member (không hiển thị PIN)
     */
    public static TableSessionResponse forMember(
            String tableId, String tableName, 
            String hostName, Set<String> memberNames, 
            LocalDateTime createdAt, LocalDateTime expiresAt) {
        return new TableSessionResponse(
                tableId, tableName, null, false, hostName, 
                memberNames, true, createdAt, expiresAt);
    }
}
