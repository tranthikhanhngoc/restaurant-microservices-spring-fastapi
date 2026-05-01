package com.example.table_service.scheduler;

import com.example.table_service.service.TableService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Scheduler dọn dẹp các bàn bị kẹt trạng thái theo thời gian định kỳ.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TableCleanupScheduler {

    private final TableService tableService;

    /**
     * Chạy định kỳ mỗi 5 phút (300000 ms)
     * Quét và giải phóng các bàn đang bị kẹt ở trạng thái OCCUPIED (do order-service lỗi)
     */
    @Scheduled(fixedRate = 300000)
    public void cleanupExpiredTables() {
        log.info("Running scheduled task to clean up expired tables...");
        try {
            tableService.releaseExpiredTables();
            log.info("Finished cleaning up expired tables.");
        } catch (Exception e) {
            log.error("Error occurred while executing cleanup expired tables task", e);
        }
    }
}
