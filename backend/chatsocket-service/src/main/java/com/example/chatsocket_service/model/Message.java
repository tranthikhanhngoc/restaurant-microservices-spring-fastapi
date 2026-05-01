package com.example.chatsocket_service.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.time.Instant;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Message {

    private String senderId;   // UUID người gửi
    private String senderRole; // Vai trò người gửi: CUSTOMER, RECEPTIONIST

    private String content;
    private String messageType; // Loại tin nhắn: TEXT, IMAGE

    @Builder.Default
    private Boolean isRead = false;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSSZ", timezone = "UTC")
    @Field(targetType = FieldType.DATE_TIME)
    private Instant createdAt;
}
