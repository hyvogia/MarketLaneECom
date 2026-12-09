package com.marketlane.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.marketlane.backend.dto.CheckoutRequestDto;
import com.marketlane.backend.dto.PurchasedItemDto;
import com.marketlane.backend.service.OrderService;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/checkout")
    public ResponseEntity<?> checkout(@RequestBody CheckoutRequestDto request, Authentication authentication) {
        try {
            OrderService.CheckoutResult result = orderService.checkout(authentication.getName(), request.getProductIds());
            return new ResponseEntity<>(result, HttpStatus.CREATED);
        } catch (ResponseStatusException ex) {
            return new ResponseEntity<>(ex.getReason(), ex.getStatusCode());
        }
    }

    @GetMapping("/library")
    public ResponseEntity<List<PurchasedItemDto>> getPurchasedLibrary(Authentication authentication) {
        return ResponseEntity.ok(orderService.getPurchasedProducts(authentication.getName()));
    }
}
