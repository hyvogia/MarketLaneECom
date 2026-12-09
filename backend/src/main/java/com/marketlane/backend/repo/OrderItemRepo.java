package com.marketlane.backend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.marketlane.backend.model.OrderItem;

@Repository
public interface OrderItemRepo extends JpaRepository<OrderItem, Long> {
    @Query("SELECT oi FROM OrderItem oi JOIN FETCH oi.order o JOIN FETCH o.user JOIN FETCH oi.product p WHERE p.seller.id = :sellerId ORDER BY o.createdAt DESC")
    List<OrderItem> findByProductSellerIdOrderByOrderCreatedAtDesc(@Param("sellerId") Integer sellerId);

    @Query("SELECT oi FROM OrderItem oi JOIN FETCH oi.order o JOIN FETCH o.user JOIN FETCH oi.product p ORDER BY o.createdAt DESC")
    List<OrderItem> findAllWithDetailsOrderByOrderCreatedAtDesc();

    boolean existsByProductId(int productId);
}
