package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Thông tin nhân viên thực hiện thao tác (lưu vết).
 * Embedded trong OrderRound.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffInfo {
    private String id;
    private String name;
}
