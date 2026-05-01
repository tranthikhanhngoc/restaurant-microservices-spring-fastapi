package com.example.table_service.dto.response;

/**
 * Response trả về sau khi kết nối bàn thành công qua QR.
 * Frontend dùng thông tin này để lưu vào localStorage và điều hướng khách.
 */
public record ConnectTableResponse(

    /** ID bàn (dùng để tham chiếu order) */
    String tableId,

    /** Tên/số bàn hiển thị */
    String tableName,

    /** Tên khu vực */
    String areaName,

    /** Thông báo kết quả */
    String message
) {}
