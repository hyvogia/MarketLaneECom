package com.marketlane.backend.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.marketlane.backend.model.UserLibrary;

@Repository
public interface UserLibraryRepo extends JpaRepository<UserLibrary, Long> {
    List<UserLibrary> findByUserIdOrderByPurchasedAtDesc(Integer userId);
    boolean existsByUserIdAndProductId(Integer userId, int productId);
    boolean existsByUserId(Integer userId);
}
