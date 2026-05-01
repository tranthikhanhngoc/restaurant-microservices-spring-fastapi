package com.example.chatsocket_service.repository;

import com.example.chatsocket_service.model.Conversation;
import com.example.chatsocket_service.model.ConversationStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends MongoRepository<Conversation, String> {
    Optional<Conversation> findByCustomerId(String customerId);

    List<Conversation> findByStatus(ConversationStatus status);

    List<Conversation> findAllByOrderByUpdatedAtDesc();
}
