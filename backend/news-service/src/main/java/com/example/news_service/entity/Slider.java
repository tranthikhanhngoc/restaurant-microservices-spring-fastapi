package com.example.news_service.entity;

import java.time.LocalDateTime;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "sliders")
public class Slider {
    @Id
    private String id;

    private String title;
    
    private String description;

    @Field("image_url")
    private String imageUrl;

    @Field("redirect_url")
    private String redirectUrl;

    @Field("author_id")
    private String authorId;

    @Field("is_active")
    @Builder.Default
    private Boolean isActive = true;

    @Field("order_index")
    private Integer orderIndex;

    @Field("created_at")
    @CreatedDate
    private LocalDateTime createdAt;

    @Field("updated_at")
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
