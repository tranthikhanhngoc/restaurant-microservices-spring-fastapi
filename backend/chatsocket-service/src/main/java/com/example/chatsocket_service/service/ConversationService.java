package com.example.chatsocket_service.service;

import com.example.chatsocket_service.model.Conversation;
import com.example.chatsocket_service.model.ConversationStatus;
import com.example.chatsocket_service.model.LastMessage;
import com.example.chatsocket_service.repository.ConversationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository conversationRepository;

    public Conversation getOrCreateConversation(String customerId, String customerName) {
        Optional<Conversation> existing = conversationRepository.findByCustomerId(customerId);
        if (existing.isPresent()) {
            return existing.get();
        }

        Conversation conversation = Conversation.builder()
                .customerId(customerId)
                .roomName("Hỗ trợ khách hàng: " + customerName)
                .status(ConversationStatus.OPEN)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        return conversationRepository.save(conversation);
    }

    /**
     * Lấy tất cả các cuộc hội thoại được sắp xếp theo hoạt động mới nhất (dành cho trang quản lý của tiếp tân).
     */
    public List<Conversation> findAllConversations() {
        return conversationRepository.findAllByOrderByUpdatedAtDesc();
    }

    /**
     * Lấy cuộc hội thoại theo ID khách hàng.
     */
    public Optional<Conversation> findByCustomerId(String customerId) {
        return conversationRepository.findByCustomerId(customerId);
    }

    /**
     * Lấy cuộc hội thoại theo ID.
     */
    public Optional<Conversation> findById(String conversationId) {
        return conversationRepository.findById(conversationId);
    }

    /**
     * Cập nhật thông tin tin nhắn cuối cùng và thời gian cập nhật.
     */
    public void updateLastMessage(String conversationId, LastMessage lastMessage) {
        conversationRepository.findById(conversationId).ifPresent(conversation -> {
            conversation.setLastMessage(lastMessage);
            conversation.setUpdatedAt(Instant.now());
            conversationRepository.save(conversation);
        });
    }

    /**
     * Đóng cuộc hội thoại.
     */
    public void closeConversation(String conversationId) {
        conversationRepository.findById(conversationId).ifPresent(conversation -> {
            conversation.setStatus(ConversationStatus.CLOSED);
            conversation.setUpdatedAt(Instant.now());
            conversationRepository.save(conversation);
        });
    }
}
