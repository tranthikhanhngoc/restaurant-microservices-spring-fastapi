package com.example.order_service.controller;

import com.example.order_service.dto.request.AddToCartRequest;
import com.example.order_service.dto.request.UpdateCartItemRequest;
import com.example.order_service.dto.response.ApiResponse;
import com.example.order_service.dto.response.CartResponse;
import com.example.order_service.service.CartService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Controller quản lý Giỏ hàng cá nhân
 */
@RestController
@RequestMapping("/api/orders/cart")
@RequiredArgsConstructor
@Tag(name = "Cart", description = "APIs quản lý giỏ hàng cá nhân")
public class CartController {
    
    private final CartService cartService;
    
    @GetMapping
    @Operation(summary = "Lấy giỏ hàng cá nhân")
    public ResponseEntity<ApiResponse<CartResponse>> getPersonalCart(
            @RequestParam String userId) {
        CartResponse cart = cartService.getPersonalCart(userId);
        return ResponseEntity.ok(ApiResponse.success(cart));
    }
    
    @PostMapping("/items")
    @Operation(summary = "Thêm món vào giỏ cá nhân")
    public ResponseEntity<ApiResponse<CartResponse>> addToPersonalCart(
            @RequestParam String userId,
            @Valid @RequestBody AddToCartRequest request) {
        CartResponse cart = cartService.addToPersonalCart(userId, request);
        return ResponseEntity.ok(ApiResponse.success("Item added to cart.", cart));
    }
    
    @PutMapping("/items/{menuItemId}")
    @Operation(summary = "Cập nhật số lượng món")
    public ResponseEntity<ApiResponse<CartResponse>> updatePersonalCartItem(
            @RequestParam String userId,
            @PathVariable String menuItemId,
            @Valid @RequestBody UpdateCartItemRequest request) {
        CartResponse cart = cartService.updatePersonalCartItem(userId, menuItemId, request);
        return ResponseEntity.ok(ApiResponse.success("Cart updated.", cart));
    }
    
    @DeleteMapping("/items/{menuItemId}")
    @Operation(summary = "Xóa món khỏi giỏ")
    public ResponseEntity<ApiResponse<CartResponse>> removeFromPersonalCart(
            @RequestParam String userId,
            @PathVariable String menuItemId) {
        CartResponse cart = cartService.removeFromPersonalCart(userId, menuItemId);
        return ResponseEntity.ok(ApiResponse.success("Item removed.", cart));
    }
    
    @DeleteMapping
    @Operation(summary = "Xóa toàn bộ giỏ hàng")
    public ResponseEntity<ApiResponse<Void>> clearPersonalCart(
            @RequestParam String userId) {
        cartService.clearPersonalCart(userId);
        return ResponseEntity.ok(ApiResponse.success("Cart cleared.", null));
    }
}
