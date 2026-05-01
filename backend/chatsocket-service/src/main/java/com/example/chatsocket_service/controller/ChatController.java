package com.example.chatsocket_service.controller;

import com.example.chatsocket_service.model.Conversation;
import com.example.chatsocket_service.model.Message;
import com.example.chatsocket_service.model.UserCache;
import com.example.chatsocket_service.service.ConversationService;
import com.example.chatsocket_service.service.MessageService;
import com.example.chatsocket_service.service.UserCacheService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class ChatController {

    private final SimpMessagingTemplate messagingTemplate;
    private final MessageService messageService;
    private final ConversationService conversationService;
    private final UserCacheService userCacheService;

    /**
     * Gửi tin nhắn đến một cuộc hội thoại cụ thể.
     * Client gửi đến: /app/chat.sendMessage/{conversationId}
     * Tin nhắn sẽ được chuyển tiếp đến: /topic/conversation/{conversationId}
     */
    @MessageMapping("/chat.sendMessage/{conversationId}")
    public void sendMessage(
            @DestinationVariable String conversationId,
            @Payload Message message) {

        Message saved = messageService.saveMessage(conversationId, message);

        // Gửi tới tất cả những người đang theo dõi cuộc hội thoại này
        messagingTemplate.convertAndSend(
                "/topic/conversation/" + conversationId, saved);
    }

    /**
     * Đăng ký người dùng khi họ kết nối.
     * Client gửi đến: /app/chat.addUser
     * Hàm này cập nhật users_cache và tùy chọn tạo cuộc hội thoại cho khách hàng.
     */
    @MessageMapping("/chat.addUser")
    public void addUser(@Payload UserCache userCache) {
        // Cập nhật users_cache
        userCacheService.saveOrUpdate(userCache);

        // Tự động tạo cuộc hội thoại cho khách hàng
        if ("CUSTOMER".equals(userCache.getRole())) {
            Conversation conversation = conversationService
                    .getOrCreateConversation(userCache.getId(), userCache.getFullName());

            // Thông báo cho khách hàng về cuộc hội thoại của họ
            messagingTemplate.convertAndSend(
                    "/topic/user/" + userCache.getId() + "/conversation", conversation);
        }
    }
}
