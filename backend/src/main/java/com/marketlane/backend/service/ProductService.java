package com.marketlane.backend.service;

import java.io.IOException;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.marketlane.backend.dto.ProductResponseDto;
import com.marketlane.backend.mapper.ProductMapper;
import com.marketlane.backend.model.Product;
import com.marketlane.backend.model.User;
import com.marketlane.backend.repo.OrderItemRepo;
import com.marketlane.backend.repo.ProductRepo;
import com.marketlane.backend.repo.UserRepo;

@Service
public class ProductService {

    @Autowired
    private ProductRepo repo;

    @Autowired
    private ProductMapper productMapper;

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private OrderItemRepo orderItemRepo;

    public List<Product> getAllProducts() {
        return repo.findAll();
    }

    public List<Product> getProductsByCategory(String category) {
        return repo.findByCategoryIgnoreCase(category);
    }

    public List<Product> getProductsBySeller(String username) {
        User user = getRequiredUser(username);
        if ("ROLE_ADMIN".equals(user.getRole())) {
            return repo.findAll();
        }
        return repo.findBySellerIdOrderByIdDesc(user.getId());
    }

    public Product getProductById(int id) {
        return repo.findById(id).orElse(null);
    }

    public Product addProduct(Product product, MultipartFile imageFile) throws IOException {
        return addProductForUser(product, imageFile, null);
    }

    public Product addProductForUser(Product product, MultipartFile imageFile, String username) throws IOException {
        validateProduct(product);
        if (username != null) {
            User seller = getRequiredUser(username);
            product.setSeller(seller);
            product.setSellerUsername(seller.getUsername());
        }
        if (imageFile != null && !imageFile.isEmpty()) {
            product.setImageName(imageFile.getOriginalFilename());
            product.setImageType(imageFile.getContentType());
            product.setImageData(imageFile.getBytes());
        }
        product.setProductAvailable(product.getStockQuantity() > 0);
        return repo.save(product);
    }

    public Product updateProduct(int id, Product incoming, MultipartFile imageFile) throws IOException {
        return updateProductForUser(id, incoming, imageFile, null);
    }

    public Product updateProductForUser(int id, Product incoming, MultipartFile imageFile, String username) throws IOException {
        validateProduct(incoming);
        Product existing = repo.findById(id).orElse(null);
        if (existing == null) return null;

        if (username != null) {
            verifyCanManageProduct(existing, getRequiredUser(username));
        }

        existing.setName(incoming.getName());
        existing.setDescription(incoming.getDescription());
        existing.setBrand(incoming.getBrand());
        existing.setPrice(incoming.getPrice());
        existing.setCategory(incoming.getCategory());
        existing.setReleaseDate(incoming.getReleaseDate());
        existing.setStockQuantity(incoming.getStockQuantity());
        existing.setProductAvailable(existing.getStockQuantity() > 0);

        if (imageFile != null && !imageFile.isEmpty()) {
            existing.setImageName(imageFile.getOriginalFilename());
            existing.setImageType(imageFile.getContentType());
            existing.setImageData(imageFile.getBytes());
        }

        return repo.save(existing);
    }

    public void deleteProduct(int id) {
        repo.deleteById(id);
    }

    public void deleteProductForUser(int id, String username) {
        Product existing = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

        verifyCanManageProduct(existing, getRequiredUser(username));

        if (orderItemRepo.existsByProductId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete a product that buyers already purchased; set stock to 0 instead.");
        }

        repo.deleteById(id);
    }

    public List<Product> searchProducts(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return repo.findAll();
        }
        return repo.searchProducts(keyword.trim());
    }

    public List<ProductResponseDto> searchProducts() {
        return repo.findAll().stream().map(product -> productMapper.toProductResponseDto(product)).toList();
    }

    private User getRequiredUser(String username) {
        return userRepo.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private void verifyCanManageProduct(Product product, User actor) {
        if ("ROLE_ADMIN".equals(actor.getRole())) {
            return;
        }
        if (product.getSeller() != null && product.getSeller().getId().equals(actor.getId())) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage your own products");
    }

    private void validateProduct(Product product) {
        if (product.getName() == null || product.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product name is required");
        }
        if (product.getPrice() == null || product.getPrice().signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product price is required and must be 0 or greater");
        }
        if (product.getCategory() == null || product.getCategory().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product category is required");
        }
        if (product.getStockQuantity() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock quantity must be 0 or greater");
        }
    }
}
