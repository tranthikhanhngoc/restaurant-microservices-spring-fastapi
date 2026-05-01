package com.example.table_service.service;

import com.example.table_service.event.TableConnectedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

/**
 * Service publish Kafka events từ Table Service.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class KafkaProducerService {

    private static final String TABLE_CONNECTED_TOPIC = "table-connected";

    private final KafkaTemplate<String, Object> kafkaTemplate;

    /**
     * Publish event khi khách quét QR và kết nối bàn thành công.
     * Order-service sẽ consume event này để tạo DINE_IN Order.
     *
     * @param event Thông tin bàn vừa được kết nối
     */
    public void publishTableConnected(TableConnectedEvent event) {
        log.info("Publishing TableConnectedEvent to topic '{}': tableId={}, tableName={}",
                TABLE_CONNECTED_TOPIC, event.getTableId(), event.getTableName());

        kafkaTemplate.send(TABLE_CONNECTED_TOPIC, event.getTableId(), event);
    }
}
