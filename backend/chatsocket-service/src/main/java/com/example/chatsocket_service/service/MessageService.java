package com.example.chatsocket_service.service;

import com.example.chatsocket_service.model.LastMessage;
import com.example.chatsocket_service.model.Message;
import com.example.chatsocket_service.model.MessageThread;
import com.example.chatsocket_service.repository.MessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final ConversationService conversationService;

    public Message saveMessage(String conversationId, Message message) {
        message.setCreatedAt(Instant.now());
        if (message.getIsRead() == null) {
            message.setIsRead(false);
        }
        if (message.getMessageType() == null) {
            message.setMessageType("TEXT");
        }

        MessageThread thread = messageRepository.findByConversationId(conversationId)
                .orElseGet(() -> MessageThread.builder().conversationId(conversationId).build());

        thread.getMessageList().add(message);
        messageRepository.save(thread);

        // Cập nhật tin nhắn cuối cùng của cuộc hội thoại
        LastMessage lastMessage = LastMessage.builder()
                .text(message.getContent())
                .senderId(message.getSenderId())
                .createdAt(message.getCreatedAt())
                .build();
        conversationService.updateLastMessage(conversationId, lastMessage);

        return message;
    }

    /**
     * Lấy tất cả tin nhắn của một cuộc hội thoại theo thứ tự thời gian.
     */
    public List<Message> getMessages(String conversationId) {
        return messageRepository.findByConversationId(conversationId)
                .map(MessageThread::getMessageList)
                .orElse(Collections.emptyList());
    }

    /**
     * Lấy số lượng tin nhắn chưa đọc của một người dùng trong một cuộc hội thoại.
     */
    public long getUnreadCount(String conversationId, String userId) {
        return messageRepository.findMessageListByConversationId(conversationId)
                .map(thread -> thread.getMessageList().stream()
                        .filter(m -> !m.getIsRead() && !userId.equals(m.getSenderId()))
                        .count())
                .orElse(0L);
    }

    /**
     * Đánh dấu tất cả tin nhắn trong một cuộc hội thoại là đã đọc cho một người dùng cụ thể.
     * Đánh dấu các tin nhắn KHÔNG được gửi bởi người dùng này là đã đọc.
     */
    public void markAsRead(String conversationId, String userId) {
        messageRepository.findByConversationId(conversationId).ifPresent(thread -> {
            boolean isUpdated = false;
            for (Message m : thread.getMessageList()) {
                if (!userId.equals(m.getSenderId()) && !m.getIsRead()) {
                    m.setIsRead(true);
                    isUpdated = true;
                }
            }
            if (isUpdated) {
                messageRepository.save(thread);
            }
        });
    }
}
