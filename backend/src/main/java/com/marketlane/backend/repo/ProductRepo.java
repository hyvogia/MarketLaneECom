package com.marketlane.backend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.marketlane.backend.model.Product;

@Repository
public interface ProductRepo extends JpaRepository<Product, Integer> {
    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findBySellerIdOrderByIdDesc(Integer sellerId);

    boolean existsBySellerId(Integer sellerId);

    @Query("SELECT p FROM Product p WHERE " +
           "LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
           "LOWER(p.brand) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Product> searchProducts(@Param("keyword") String keyword);
}
