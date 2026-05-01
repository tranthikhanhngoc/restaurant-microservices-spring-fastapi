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
@Document(collection = "news")
public class News {
    @Id
    private String id;

    private String title;
    
    private String content;

    @Field("thumbnail_url")
    private String thumbnailUrl;

    @Field("author_id")
    private String authorId;

    @Field("published_at")
    private LocalDateTime publishedAt;

    @Field("view_count")
    @Builder.Default
    private Long viewCount = 0L;

    @Field("is_active")
    @Builder.Default
    private Boolean isActive = true;

    @Field("created_at")
    @CreatedDate
    private LocalDateTime createdAt;

    @Field("updated_at")
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
