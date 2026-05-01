package com.example.reservation_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.mapping.Field;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PreOrderItem {
    @Field("menu_item_id")
    private String menuItemId;

    @Field("menu_item_name")
    private String menuItemName;

    @Field("quantity")
    private int quantity;
}
