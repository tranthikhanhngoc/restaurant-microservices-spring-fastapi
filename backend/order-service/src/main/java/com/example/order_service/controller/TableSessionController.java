package com.example.order_service.controller;

import com.example.order_service.dto.request.CreateTableSessionRequest;
import com.example.order_service.dto.request.JoinTableSessionRequest;
import com.example.order_service.dto.response.ApiResponse;
import com.example.order_service.dto.response.TableSessionResponse;
import com.example.order_service.service.TableSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Controller quản lý Table Session (mô hình Table Host)
 */
@RestController
@RequestMapping("/api/orders/sessions")
@RequiredArgsConstructor
@Tag(name = "Table Session", description = "APIs quản lý phiên ngồi tại bàn với mô hình Table Host")
public class TableSessionController {
    
    private final TableSessionService tableSessionService;
    
    /**
     * Tạo session mới - người tạo trở thành Host
     */
    @PostMapping
    @Operation(summary = "Tạo Table Session mới", 
            description = "Tạo phiên ngồi mới cho bàn. Người tạo sẽ trở thành Host và nhận được mã PIN 4 số để chia sẻ với bạn bè.")
    public ResponseEntity<ApiResponse<TableSessionResponse>> createSession(
            @Valid @RequestBody CreateTableSessionRequest request) {
        
        TableSessionResponse session = tableSessionService.createSession(request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Session created. Share the PIN with your friends.", session));
    }
    
    /**
     * Tham gia session với PIN
     */
    @PostMapping("/{tableId}/join")
    @Operation(summary = "Tham gia Table Session", 
            description = "Tham gia vào phiên ngồi đã có sẵn bằng mã PIN từ Host.")
    public ResponseEntity<ApiResponse<TableSessionResponse>> joinSession(
            @PathVariable String tableId,
            @Valid @RequestBody JoinTableSessionRequest request) {
        
        // Override tableId from path
        JoinTableSessionRequest updatedRequest = new JoinTableSessionRequest(
                tableId, request.userId(), request.userName(), request.pin());
        
        TableSessionResponse session = tableSessionService.joinSession(updatedRequest);
        return ResponseEntity.ok(ApiResponse.success("Joined session successfully.", session));
    }
    
    /**
     * Lấy thông tin session
     */
    @GetMapping("/{tableId}")
    @Operation(summary = "Lấy thông tin Table Session", 
            description = "Lấy thông tin phiên ngồi. Host sẽ thấy mã PIN, Member thì không.")
    public ResponseEntity<ApiResponse<TableSessionResponse>> getSession(
            @PathVariable String tableId,
            @RequestParam String userId) {
        
        TableSessionResponse session = tableSessionService.getSession(tableId, userId);
        return ResponseEntity.ok(ApiResponse.success(session));
    }
    
    /**
     * Đóng session - chỉ Host hoặc Staff
     */
    @DeleteMapping("/{tableId}")
    @Operation(summary = "Đóng Table Session", 
            description = "Đóng phiên ngồi. Chỉ Host hoặc Staff mới có quyền thực hiện.")
    public ResponseEntity<ApiResponse<Void>> closeSession(
            @PathVariable String tableId,
            @RequestParam String userId,
            @RequestParam(defaultValue = "false") boolean isStaff) {
        
        tableSessionService.closeSession(tableId, userId, isStaff);
        return ResponseEntity.ok(ApiResponse.success("Session closed successfully.", null));
    }
    
    /**
     * Chuyển quyền Host
     */
    @PostMapping("/{tableId}/transfer-host")
    @Operation(summary = "Chuyển quyền Host", 
            description = "Chuyển quyền Host cho thành viên khác trong session.")
    public ResponseEntity<ApiResponse<TableSessionResponse>> transferHost(
            @PathVariable String tableId,
            @RequestParam String currentHostId,
            @RequestParam String newHostId,
            @RequestParam(required = false) String newHostName) {
        
        TableSessionResponse session = tableSessionService.transferHost(
                tableId, currentHostId, newHostId, newHostName);
        return ResponseEntity.ok(ApiResponse.success("Host transferred successfully.", session));
    }
}
