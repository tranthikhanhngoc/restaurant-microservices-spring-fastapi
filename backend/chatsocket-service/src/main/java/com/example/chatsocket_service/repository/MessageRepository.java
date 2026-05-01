package com.example.chatsocket_service.repository;

import com.example.chatsocket_service.model.MessageThread;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.Optional;

public interface MessageRepository extends MongoRepository<MessageThread, String> {
    Optional<MessageThread> findByConversationId(String conversationId);

    // Truy vấn tùy chỉnh để lấy danh sách tin nhắn nhằm đếm số tin nhắn chưa đọc
    @Query(value = "{ 'conversationId': ?0 }", fields = "{ 'messageList': 1 }")
    Optional<MessageThread> findMessageListByConversationId(String conversationId);
}
