package com.example.news_service.entity;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.time.Instant;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Document(collection = "users_cache")
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UserCache {

    @Id
    @Field(targetType = FieldType.STRING)
    private String id; // UUID - synced from Identity Service

    private String fullName;
    private String role;    // CUSTOMER, RECEPTIONIST, ADMIN, MANAGER ...
    private String avatarUrl;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSSZ", timezone = "UTC")
    @Field(targetType = FieldType.DATE_TIME)
    private Instant lastActive;
}
