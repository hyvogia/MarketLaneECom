package com.marketlane.backend.controller;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.marketlane.backend.model.Product;
import com.marketlane.backend.model.User;
import com.marketlane.backend.repo.OrderRepo;
import com.marketlane.backend.repo.ProductRepo;
import com.marketlane.backend.repo.UserLibraryRepo;
import com.marketlane.backend.repo.UserRepo;
import com.marketlane.backend.service.ProductService;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173")
public class AdminController {

    private static final Set<String> VALID_ROLES = Set.of("ROLE_USER", "ROLE_SELLER", "ROLE_ADMIN");

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private OrderRepo orderRepo;

    @Autowired
    private UserLibraryRepo userLibraryRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ProductService productService;

    @GetMapping("/users")
    public ResponseEntity<List<Map<String, Object>>> listUsers() {
        List<User> users = userRepo.findAll();
        List<Map<String, Object>> out = users.stream().map(u -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", u.getId());
            m.put("username", u.getUsername());
            m.put("role", u.getRole());
            m.put("active", u.isActive());
            return m;
        }).toList();
        return ResponseEntity.ok(out);
    }

    @PostMapping("/users")
    public ResponseEntity<?> createUser(@RequestBody Map<String, String> body) {
        String username = body.get("username");
        String password = body.get("password");
        String role = body.getOrDefault("role", "ROLE_USER");
        if (username == null || password == null) {
            return new ResponseEntity<>("Missing fields", HttpStatus.BAD_REQUEST);
        }
        if (!VALID_ROLES.contains(role)) {
            return new ResponseEntity<>("Invalid role", HttpStatus.BAD_REQUEST);
        }
        if (userRepo.findByUsername(username).isPresent()) {
            return new ResponseEntity<>("User exists", HttpStatus.CONFLICT);
        }
        User u = new User(username, passwordEncoder.encode(password), role);
        userRepo.save(u);
        return new ResponseEntity<>(Map.of("id", u.getId(), "username", u.getUsername(), "role", u.getRole(), "active", u.isActive()), HttpStatus.CREATED);
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<?> toggleUserStatus(@PathVariable Integer id, @RequestBody(required = false) Map<String, Boolean> body, Authentication authentication) {
        User user = userRepo.findById(id).orElse(null);
        if (user == null) {
            return new ResponseEntity<>("User not found", HttpStatus.NOT_FOUND);
        }

        boolean nextActive = !user.isActive();
        if (body != null && body.containsKey("active") && body.get("active") != null) {
            nextActive = body.get("active");
        }

        if (authentication != null && user.getUsername().equals(authentication.getName()) && !nextActive) {
            return new ResponseEntity<>("Cannot deactivate your own account", HttpStatus.BAD_REQUEST);
        }

        user.setActive(nextActive);
        userRepo.save(user);
        return ResponseEntity.ok(Map.of("id", user.getId(), "username", user.getUsername(), "role", user.getRole(), "active", user.isActive()));
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<?> updateUserRole(@PathVariable Integer id, @RequestBody Map<String, String> body, Authentication authentication) {
        User user = userRepo.findById(id).orElse(null);
        if (user == null) {
            return new ResponseEntity<>("User not found", HttpStatus.NOT_FOUND);
        }

        String role = null;
        if (body != null) {
            role = body.get("role");
        }
        if (role == null || !VALID_ROLES.contains(role)) {
            return new ResponseEntity<>("Invalid role", HttpStatus.BAD_REQUEST);
        }

        if (authentication != null && user.getUsername().equals(authentication.getName()) && !"ROLE_ADMIN".equals(role)) {
            return new ResponseEntity<>("Cannot change your own admin role", HttpStatus.BAD_REQUEST);
        }

        user.setRole(role);
        userRepo.save(user);
        return ResponseEntity.ok(Map.of("id", user.getId(), "username", user.getUsername(), "role", user.getRole(), "active", user.isActive()));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Integer id) {
        if (!userRepo.existsById(id)) {
            return new ResponseEntity<>("Not found", HttpStatus.NOT_FOUND);
        }

        if (productRepo.existsBySellerId(id) || orderRepo.existsByUserId(id) || userLibraryRepo.existsByUserId(id)) {
            return new ResponseEntity<>("Cannot delete user with existing products or orders; deactivate the account instead.", HttpStatus.CONFLICT);
        }

        try {
            userRepo.deleteById(id);
            return ResponseEntity.ok(Map.of("deleted", id));
        } catch (DataIntegrityViolationException ex) {
            return new ResponseEntity<>("Cannot delete user with existing references; deactivate the account instead.", HttpStatus.CONFLICT);
        }
    }

    @GetMapping("/products")
    public ResponseEntity<List<Product>> listProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Integer id, Authentication authentication) {
        try {
            if (authentication != null) {
                productService.deleteProductForUser(id, authentication.getName());
                return ResponseEntity.ok(Map.of("deleted", id));
            }
            Product p = productService.getProductById(id);
            if (p == null) {
                return new ResponseEntity<>("Not found", HttpStatus.NOT_FOUND);
            }
            productService.deleteProduct(id);
            return ResponseEntity.ok(Map.of("deleted", id));
        } catch (ResponseStatusException ex) {
            return new ResponseEntity<>(ex.getReason(), ex.getStatusCode());
        }
    }

    @GetMapping("/analytics")
    public ResponseEntity<?> analytics() {
        List<Product> products = productService.getAllProducts();
        int productCount = products.size();
        int totalStock = products.stream().mapToInt(p -> p.getStockQuantity()).sum();

        BigDecimal avgPrice = BigDecimal.ZERO;
        if (!products.isEmpty()) {
            BigDecimal sum = products.stream().map(Product::getPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
            avgPrice = sum.divide(BigDecimal.valueOf(productCount), 2, RoundingMode.HALF_UP);
        }

        Map<String, Object> out = new HashMap<>();
        out.put("productCount", productCount);
        out.put("totalStock", totalStock);
        out.put("avgPrice", avgPrice.doubleValue());
        return ResponseEntity.ok(out);
    }
}
