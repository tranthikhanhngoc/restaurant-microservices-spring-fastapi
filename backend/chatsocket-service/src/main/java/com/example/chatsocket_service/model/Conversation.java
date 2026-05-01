package com.example.chatsocket_service.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.time.Instant;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Document(collection = "conversations")
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Conversation {

    @Id
    @Field(targetType = FieldType.STRING)
    private String id;

    @Indexed(unique = true)
    private String customerId; // UUID của chủ phòng

    private String roomName; // e.g. "Hỗ trợ khách hàng: Nguyễn Văn A"

    @Builder.Default
    private ConversationStatus status = ConversationStatus.OPEN;

    private LastMessage lastMessage; // Tài liệu con được nhúng

    @LastModifiedDate
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSSZ", timezone = "UTC")
    @Field(targetType = FieldType.DATE_TIME)
    private Instant updatedAt;

    @CreatedDate
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSSZ", timezone = "UTC")
    @Field(targetType = FieldType.DATE_TIME)
    private Instant createdAt;
}
