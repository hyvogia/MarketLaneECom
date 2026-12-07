package com.marketlane.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class SellerOrderItemDto {
    private Long orderItemId;
    private Long orderId;
    private String orderStatus;
    private String buyerUsername;
    private int productId;
    private String productName;
    private BigDecimal unitPrice;
    private String licenseKey;
    private LocalDateTime createdAt;

    public SellerOrderItemDto(Long orderItemId, Long orderId, String orderStatus, String buyerUsername, int productId, String productName, BigDecimal unitPrice, String licenseKey, LocalDateTime createdAt) {
        this.orderItemId = orderItemId;
        this.orderId = orderId;
        this.orderStatus = orderStatus;
        this.buyerUsername = buyerUsername;
        this.productId = productId;
        this.productName = productName;
        this.unitPrice = unitPrice;
        this.licenseKey = licenseKey;
        this.createdAt = createdAt;
    }

    public Long getOrderItemId() { return orderItemId; }
    public Long getOrderId() { return orderId; }
    public String getOrderStatus() { return orderStatus; }
    public String getBuyerUsername() { return buyerUsername; }
    public int getProductId() { return productId; }
    public String getProductName() { return productName; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public String getLicenseKey() { return licenseKey; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
