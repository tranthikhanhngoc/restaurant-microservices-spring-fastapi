package com.example.chatsocket_service.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.util.ArrayList;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Document(collection = "messages")
@JsonInclude(JsonInclude.Include.NON_NULL)
public class MessageThread {

    @Id
    @Field(targetType = FieldType.OBJECT_ID)
    private String id;

    @Indexed(unique = true)
    private String conversationId; // Tham chiếu đến cuộc hội thoại

    @Builder.Default
    private List<Message> messageList = new ArrayList<>();
}
