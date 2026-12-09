package com.marketlane.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PurchasedItemDto {
    private Long id;
    private Long orderId;
    private int productId;
    private String productName;
    private String brand;
    private String category;
    private BigDecimal price;
    private String licenseKey;
    private LocalDateTime purchasedAt;

    public PurchasedItemDto(Long id, Long orderId, int productId, String productName, String brand, String category, BigDecimal price, String licenseKey, LocalDateTime purchasedAt) {
        this.id = id;
        this.orderId = orderId;
        this.productId = productId;
        this.productName = productName;
        this.brand = brand;
        this.category = category;
        this.price = price;
        this.licenseKey = licenseKey;
        this.purchasedAt = purchasedAt;
    }

    public Long getId() { return id; }
    public Long getOrderId() { return orderId; }
    public int getProductId() { return productId; }
    public String getProductName() { return productName; }
    public String getBrand() { return brand; }
    public String getCategory() { return category; }
    public BigDecimal getPrice() { return price; }
    public String getLicenseKey() { return licenseKey; }
    public LocalDateTime getPurchasedAt() { return purchasedAt; }
}
