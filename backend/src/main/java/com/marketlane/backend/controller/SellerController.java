package com.marketlane.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.marketlane.backend.dto.SellerOrderItemDto;
import com.marketlane.backend.model.Product;
import com.marketlane.backend.service.OrderService;
import com.marketlane.backend.service.ProductService;

@RestController
@RequestMapping("/api/seller")
@CrossOrigin(origins = "http://localhost:5173")
public class SellerController {

    private final ProductService productService;
    private final OrderService orderService;

    public SellerController(ProductService productService, OrderService orderService) {
        this.productService = productService;
        this.orderService = orderService;
    }

    @GetMapping("/products")
    public ResponseEntity<List<Product>> listMyProducts(Authentication authentication) {
        return ResponseEntity.ok(productService.getProductsBySeller(authentication.getName()));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<SellerOrderItemDto>> listIncomingOrders(Authentication authentication) {
        return ResponseEntity.ok(orderService.getSellerOrders(authentication.getName()));
    }

    @PatchMapping("/orders/{orderId}/status")
    public ResponseEntity<?> updateOrderStatus(@PathVariable Long orderId, @RequestBody Map<String, String> body, Authentication authentication) {
        try {
            orderService.updateOrderStatus(authentication.getName(), orderId, body.get("status"));
            return ResponseEntity.ok(Map.of("orderId", orderId, "status", body.get("status")));
        } catch (ResponseStatusException ex) {
            return new ResponseEntity<>(ex.getReason(), ex.getStatusCode());
        }
    }
}
