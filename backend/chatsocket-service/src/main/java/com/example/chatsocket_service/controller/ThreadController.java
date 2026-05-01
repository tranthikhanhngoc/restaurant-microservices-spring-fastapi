package com.example.chatsocket_service.controller;

import com.example.chatsocket_service.model.Conversation;
import com.example.chatsocket_service.model.Message;
import com.example.chatsocket_service.model.UserCache;
import com.example.chatsocket_service.service.ConversationService;
import com.example.chatsocket_service.service.MessageService;
import com.example.chatsocket_service.service.UserCacheService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller để quản lý các cuộc hội thoại và tin nhắn
 */
@RestController
@RequestMapping("/api/chatsocket")
@RequiredArgsConstructor
public class ThreadController {

    private final ConversationService conversationService;
    private final MessageService messageService;
    private final UserCacheService userCacheService;

    // ==================== Các Endpoint cho Cuộc hội thoại ====================

    /**
     * Lấy tất cả các cuộc hội thoại được sắp xếp theo hoạt động mới nhất (dành cho trang quản lý của tiếp tân)
     */
    @GetMapping("/conversations")
    public ResponseEntity<List<Conversation>> getAllConversations() {
        return ResponseEntity.ok(conversationService.findAllConversations());
    }

    /**
     * Lấy cuộc hội thoại của khách hàng
     */
    @GetMapping("/conversations/customer/{customerId}")
    public ResponseEntity<Conversation> getConversationByCustomer(@PathVariable String customerId) {
        return conversationService.findByCustomerId(customerId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Lấy cuộc hội thoại theo ID
     */
    @GetMapping("/conversations/{conversationId}")
    public ResponseEntity<Conversation> getConversation(@PathVariable String conversationId) {
        return conversationService.findById(conversationId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ==================== Các Endpoint cho Tin nhắn ====================

    /**
     * Lấy tất cả tin nhắn của một cuộc hội thoại theo thứ tự thời gian
     */
    @GetMapping("/conversations/{conversationId}/messages")
    public ResponseEntity<List<Message>> getMessages(@PathVariable String conversationId) {
        List<Message> messages = messageService.getMessages(conversationId);
        return ResponseEntity.ok(messages);
    }

    /**
     * Đánh dấu tất cả các tin nhắn chưa đọc trong một cuộc hội thoại là đã đọc cho người dùng
     */
    @PutMapping("/conversations/{conversationId}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable String conversationId,
            @RequestParam String userId) {
        messageService.markAsRead(conversationId, userId);
        return ResponseEntity.ok().build();
    }

    /**
     * Đóng cuộc hội thoại
     */
    @PutMapping("/conversations/{conversationId}/close")
    public ResponseEntity<Void> closeConversation(@PathVariable String conversationId) {
        conversationService.closeConversation(conversationId);
        return ResponseEntity.ok().build();
    }

    // ==================== Các Endpoint cho UserCache ====================

    /**
     * Lưu hoặc cập nhật người dùng trong cache
     */
    @PostMapping("/users")
    public ResponseEntity<UserCache> saveUser(@RequestBody UserCache userCache) {
        return ResponseEntity.ok(userCacheService.saveOrUpdate(userCache));
    }

    /**
     * Lấy người dùng từ cache
     */
    @GetMapping("/users/{userId}")
    public ResponseEntity<UserCache> getUser(@PathVariable String userId) {
        return userCacheService.findById(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ==================== Kiểm tra trạng thái hệ thống ====================

    /**
     * Endpoint kiểm tra trạng thái hệ thống
     */
    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("ChatSocket Service is running");
    }
}
