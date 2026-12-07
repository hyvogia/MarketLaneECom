package com.marketlane.backend.dto;

import java.util.List;

public class CheckoutRequestDto {
    private List<Integer> productIds;

    public List<Integer> getProductIds() { return productIds; }
    public void setProductIds(List<Integer> productIds) { this.productIds = productIds; }
}
