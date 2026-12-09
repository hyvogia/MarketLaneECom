package com.marketlane.backend.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.marketlane.backend.dto.PurchasedItemDto;
import com.marketlane.backend.dto.SellerOrderItemDto;
import com.marketlane.backend.model.Order;
import com.marketlane.backend.model.OrderItem;
import com.marketlane.backend.model.Product;
import com.marketlane.backend.model.User;
import com.marketlane.backend.model.UserLibrary;
import com.marketlane.backend.repo.OrderItemRepo;
import com.marketlane.backend.repo.OrderRepo;
import com.marketlane.backend.repo.ProductRepo;
import com.marketlane.backend.repo.UserLibraryRepo;
import com.marketlane.backend.repo.UserRepo;

@Service
public class OrderService {

    private static final Set<String> VALID_STATUSES = Set.of("PENDING", "PROCESSING", "FULFILLED", "CANCELLED");

    private final UserRepo userRepo;
    private final ProductRepo productRepo;
    private final OrderRepo orderRepo;
    private final OrderItemRepo orderItemRepo;
    private final UserLibraryRepo userLibraryRepo;

    public OrderService(UserRepo userRepo, ProductRepo productRepo, OrderRepo orderRepo, OrderItemRepo orderItemRepo, UserLibraryRepo userLibraryRepo) {
        this.userRepo = userRepo;
        this.productRepo = productRepo;
        this.orderRepo = orderRepo;
        this.orderItemRepo = orderItemRepo;
        this.userLibraryRepo = userLibraryRepo;
    }

    @Transactional
    public CheckoutResult checkout(String username, List<Integer> productIds) {
        if (productIds == null || productIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }

        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        Set<Integer> seenIds = new HashSet<>();
        List<Product> productsToBuy = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (Integer productId : productIds) {
            if (productId == null || !seenIds.add(productId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only one copy per game can be purchased");
            }

            Product product = productRepo.findById(productId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found: " + productId));

            if (!product.isProductAvailable() || product.getStockQuantity() <= 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Product out of stock: " + product.getName());
            }

            if (userLibraryRepo.existsByUserIdAndProductId(user.getId(), product.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You already own: " + product.getName());
            }

            productsToBuy.add(product);
            totalAmount = totalAmount.add(product.getPrice());
        }

        if (user.getCredit().compareTo(totalAmount) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient credit. Available: $" + user.getCredit() + ", Required: $" + totalAmount
            );
        }

        user.setCredit(user.getCredit().subtract(totalAmount));
        userRepo.save(user);

        Order order = new Order(user, totalAmount, "FULFILLED");
        List<UserLibrary> libraryEntries = new ArrayList<>();

        for (Product product : productsToBuy) {
            int updatedStock = product.getStockQuantity() - 1;
            product.setStockQuantity(updatedStock);
            product.setProductAvailable(updatedStock > 0);
            productRepo.save(product);

            String licenseKey = UUID.randomUUID().toString().toUpperCase();
            order.addItem(new OrderItem(product, product.getPrice(), licenseKey));
            libraryEntries.add(new UserLibrary(user, product, order, licenseKey));
        }

        Order savedOrder = orderRepo.save(order);
        List<UserLibrary> savedLibrary = userLibraryRepo.saveAll(libraryEntries);

        List<PurchasedItemDto> purchasedItems = savedLibrary.stream().map(this::toPurchasedItemDto).toList();
        return new CheckoutResult(savedOrder.getId(), savedOrder.getTotalAmount(), savedOrder.getStatus(), user.getCredit(), purchasedItems);
    }

    @Transactional(readOnly = true)
    public List<PurchasedItemDto> getPurchasedProducts(String username) {
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        return userLibraryRepo.findByUserIdOrderByPurchasedAtDesc(user.getId())
                .stream()
                .map(this::toPurchasedItemDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SellerOrderItemDto> getSellerOrders(String username) {
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        List<OrderItem> items;
        if ("ROLE_ADMIN".equals(user.getRole())) {
            items = orderItemRepo.findAllWithDetailsOrderByOrderCreatedAtDesc();
        } else {
            items = orderItemRepo.findByProductSellerIdOrderByOrderCreatedAtDesc(user.getId());
        }

        return items.stream().map(this::toSellerOrderItemDto).toList();
    }

    @Transactional
    public void updateOrderStatus(String username, Long orderId, String status) {
        if (status == null || !VALID_STATUSES.contains(status.toUpperCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid order status");
        }

        User actor = userRepo.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        boolean isAdmin = "ROLE_ADMIN".equals(actor.getRole());
        boolean ownsOrderProduct = order.getItems().stream()
                .anyMatch((item) -> item.getProduct().getSeller() != null && item.getProduct().getSeller().getId().equals(actor.getId()));

        if (!isAdmin && !ownsOrderProduct) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update orders for your own products");
        }

        order.setStatus(status.toUpperCase());
        orderRepo.save(order);
    }

    private SellerOrderItemDto toSellerOrderItemDto(OrderItem item) {
        Order order = item.getOrder();
        Product product = item.getProduct();
        return new SellerOrderItemDto(
                item.getId(),
                order.getId(),
                order.getStatus(),
                order.getUser().getUsername(),
                product.getId(),
                product.getName(),
                item.getUnitPrice(),
                item.getLicenseKey(),
                order.getCreatedAt()
        );
    }

    private PurchasedItemDto toPurchasedItemDto(UserLibrary entry) {
        Product product = entry.getProduct();
        Long orderId = null;
        if (entry.getOrder() != null) {
            orderId = entry.getOrder().getId();
        }
        return new PurchasedItemDto(
                entry.getId(),
                orderId,
                product.getId(),
                product.getName(),
                product.getBrand(),
                product.getCategory(),
                product.getPrice(),
                entry.getLicenseKey(),
                entry.getPurchasedAt()
        );
    }

    public record CheckoutResult(Long orderId, BigDecimal totalAmount, String status, BigDecimal remainingCredit, List<PurchasedItemDto> items) {}
}
