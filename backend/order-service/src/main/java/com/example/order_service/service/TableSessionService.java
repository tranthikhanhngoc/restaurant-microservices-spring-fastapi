package com.example.order_service.service;

import com.example.order_service.dto.request.CreateTableSessionRequest;
import com.example.order_service.dto.request.JoinTableSessionRequest;
import com.example.order_service.dto.response.TableSessionResponse;
import com.example.order_service.exception.BadRequestException;
import com.example.order_service.exception.ForbiddenException;
import com.example.order_service.exception.ResourceNotFoundException;
import com.example.order_service.model.TableSession;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.concurrent.TimeUnit;

/**
 * Service quản lý Table Session (mô hình Table Host với PIN)
 */
@Service
@Slf4j
public class TableSessionService {
    
    private static final String SESSION_KEY_PREFIX = "session:table:";
    private static final SecureRandom RANDOM = new SecureRandom();
    
    private final RedisTemplate<String, TableSession> tableSessionRedisTemplate;
    
    @Value("${session.table.ttl:21600}")
    private long sessionTtlSeconds;
    
    public TableSessionService(RedisTemplate<String, TableSession> tableSessionRedisTemplate) {
        this.tableSessionRedisTemplate = tableSessionRedisTemplate;
    }
    
    /**
     * Tạo session mới - người tạo trở thành Host
     */
    public TableSessionResponse createSession(CreateTableSessionRequest request) {
        String tableId = request.tableId();
        String key = getSessionKey(tableId);
        
        // Kiểm tra xem bàn đã có session chưa
        TableSession existingSession = tableSessionRedisTemplate.opsForValue().get(key);
        if (existingSession != null && existingSession.isActive()) {
            throw new BadRequestException("Table " + tableId + " already has an active session. " +
                    "Please join with PIN or wait for session to expire.");
        }
        
        // Sinh PIN 4 số
        String pin = generatePin();
        
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusSeconds(sessionTtlSeconds);
        
        // Tạo session mới
        TableSession session = TableSession.builder()
                .tableId(tableId)
                .tableName("Bàn " + tableId)
                .hostId(request.userId())
                .hostName(request.userName())
                .sessionPin(pin)
                .memberIds(new HashSet<>())
                .memberNames(new HashSet<>())
                .isActive(true)
                .createdAt(now)
                .expiresAt(expiresAt)
                .qrToken(request.qrToken())
                .build();
        
        // Add host as first member
        session.addMember(request.userId(), request.userName());
        
        // Lưu vào Redis với TTL
        tableSessionRedisTemplate.opsForValue().set(key, session, sessionTtlSeconds, TimeUnit.SECONDS);
        
        log.info("Created new table session for table {} with host {}", tableId, request.userId());
        
        return TableSessionResponse.forHost(
                tableId, session.getTableName(), pin, 
                session.getHostName(), session.getMemberNames(),
                now, expiresAt);
    }
    
    /**
     * Tham gia session với PIN
     */
    public TableSessionResponse joinSession(JoinTableSessionRequest request) {
        String tableId = request.tableId();
        String key = getSessionKey(tableId);
        
        TableSession session = tableSessionRedisTemplate.opsForValue().get(key);
        
        if (session == null) {
            throw new ResourceNotFoundException("Table Session", "tableId", tableId);
        }
        
        if (!session.isActive()) {
            throw new BadRequestException("Table session is no longer active");
        }
        
        // Verify PIN
        if (!session.getSessionPin().equals(request.pin())) {
            throw new ForbiddenException("Invalid PIN. Please check with the table host.");
        }
        
        // Add member
        session.addMember(request.userId(), request.userName());
        
        // Update session in Redis
        Long ttl = tableSessionRedisTemplate.getExpire(key, TimeUnit.SECONDS);
        if (ttl != null && ttl > 0) {
            tableSessionRedisTemplate.opsForValue().set(key, session, ttl, TimeUnit.SECONDS);
        } else {
            tableSessionRedisTemplate.opsForValue().set(key, session, sessionTtlSeconds, TimeUnit.SECONDS);
        }
        
        log.info("User {} joined table session {}", request.userId(), tableId);
        
        // Member không nhìn thấy PIN
        return TableSessionResponse.forMember(
                tableId, session.getTableName(),
                session.getHostName(), session.getMemberNames(),
                session.getCreatedAt(), session.getExpiresAt());
    }
    
    /**
     * Lấy thông tin session
     */
    public TableSessionResponse getSession(String tableId, String userId) {
        String key = getSessionKey(tableId);
        TableSession session = tableSessionRedisTemplate.opsForValue().get(key);
        
        if (session == null) {
            throw new ResourceNotFoundException("Table Session", "tableId", tableId);
        }
        
        // Trả về khác nhau tùy vào Host hay Member
        if (session.isHost(userId)) {
            return TableSessionResponse.forHost(
                    tableId, session.getTableName(), session.getSessionPin(),
                    session.getHostName(), session.getMemberNames(),
                    session.getCreatedAt(), session.getExpiresAt());
        } else {
            return TableSessionResponse.forMember(
                    tableId, session.getTableName(),
                    session.getHostName(), session.getMemberNames(),
                    session.getCreatedAt(), session.getExpiresAt());
        }
    }
    
    /**
     * Lấy raw session (internal use)
     */
    public TableSession getRawSession(String tableId) {
        String key = getSessionKey(tableId);
        return tableSessionRedisTemplate.opsForValue().get(key);
    }
    
    /**
     * Kiểm tra user có phải Host không
     */
    public boolean isHost(String tableId, String userId) {
        TableSession session = getRawSession(tableId);
        return session != null && session.isHost(userId);
    }
    
    /**
     * Kiểm tra user có trong session không
     */
    public boolean isMember(String tableId, String userId) {
        TableSession session = getRawSession(tableId);
        return session != null && session.isMember(userId);
    }
    
    /**
     * Đóng session (chỉ Host hoặc Staff)
     */
    public void closeSession(String tableId, String userId, boolean isStaff) {
        String key = getSessionKey(tableId);
        TableSession session = tableSessionRedisTemplate.opsForValue().get(key);
        
        if (session == null) {
            throw new ResourceNotFoundException("Table Session", "tableId", tableId);
        }
        
        // Kiểm tra quyền
        if (!isStaff && !session.isHost(userId)) {
            throw new ForbiddenException("Only the host or staff can close the session");
        }
        
        // Xóa session
        tableSessionRedisTemplate.delete(key);
        
        log.info("Closed table session {} by user {}", tableId, userId);
    }
    
    /**
     * Chuyển quyền Host
     */
    public TableSessionResponse transferHost(String tableId, String currentHostId, 
                                             String newHostId, String newHostName) {
        String key = getSessionKey(tableId);
        TableSession session = tableSessionRedisTemplate.opsForValue().get(key);
        
        if (session == null) {
            throw new ResourceNotFoundException("Table Session", "tableId", tableId);
        }
        
        if (!session.isHost(currentHostId)) {
            throw new ForbiddenException("Only the current host can transfer host privileges");
        }
        
        if (!session.isMember(newHostId)) {
            throw new BadRequestException("New host must be a member of the session");
        }
        
        // Transfer host
        session.setHostId(newHostId);
        session.setHostName(newHostName);
        
        // Update in Redis
        Long ttl = tableSessionRedisTemplate.getExpire(key, TimeUnit.SECONDS);
        if (ttl != null && ttl > 0) {
            tableSessionRedisTemplate.opsForValue().set(key, session, ttl, TimeUnit.SECONDS);
        }
        
        log.info("Transferred host from {} to {} for table {}", currentHostId, newHostId, tableId);
        
        return TableSessionResponse.forHost(
                tableId, session.getTableName(), session.getSessionPin(),
                newHostName, session.getMemberNames(),
                session.getCreatedAt(), session.getExpiresAt());
    }
    
    /**
     * Sinh PIN 4 số ngẫu nhiên
     */
    private String generatePin() {
        int pin = RANDOM.nextInt(10000);
        return String.format("%04d", pin);
    }
    
    private String getSessionKey(String tableId) {
        return SESSION_KEY_PREFIX + tableId;
    }
}
