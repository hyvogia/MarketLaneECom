package com.marketlane.backend.config;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;
import java.util.Locale;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.marketlane.backend.model.Product;
import com.marketlane.backend.model.User;
import com.marketlane.backend.repo.ProductRepo;
import com.marketlane.backend.repo.UserRepo;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepo userRepo;
    private final ProductRepo productRepo;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepo userRepo, ProductRepo productRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.productRepo = productRepo;
        this.passwordEncoder = passwordEncoder;
    }

    private record UserSeed(String username, String password, String role) {}

    private record GameSeed(String name, String brand, String description, String category, BigDecimal price, int stockQuantity, LocalDate releaseDate, String accentColor) {}

    @Override
    public void run(String... args) throws Exception {
        seedUsersIfMissing();
        User defaultSeller = userRepo.findByUsername("dylan7809@gmail.com").orElse(null);
        seedGamesIfEmpty(defaultSeller);
    }

    private void seedUsersIfMissing() {
        List<UserSeed> seeds = List.of(
                new UserSeed("admin", "admin", "ROLE_ADMIN"),
                new UserSeed("dylan7809@gmail.com", "dylan123", "ROLE_SELLER"),
                new UserSeed("andrew4821@gmail.com", "andrew123", "ROLE_USER"),
                new UserSeed("bill7394@gmail.com", "bill123", "ROLE_USER"),
                new UserSeed("carol5162@gmail.com", "carol123", "ROLE_USER")
        );

        for (UserSeed seed : seeds) {
            if (userRepo.findByUsername(seed.username()).isEmpty()) {
                User user = new User(seed.username(), passwordEncoder.encode(seed.password()), seed.role());
                userRepo.save(user);
                System.out.println("Seeded user: " + seed.username() + " (" + seed.role() + ")");
            }
        }
    }

    private void seedGamesIfEmpty(User defaultSeller) {
        if (productRepo.count() > 0) return;

        List<GameSeed> seeds = List.of(
                new GameSeed("Elden Ring", "FromSoftware", "Digital PC key for the open-world action RPG across the Lands Between.", "RPG", new BigDecimal("59.99"), 120, LocalDate.of(2022, 2, 25), "#f59e0b"),
                new GameSeed("Baldur's Gate 3", "Larian Studios", "Digital edition of the story-rich party RPG set in the Forgotten Realms.", "RPG", new BigDecimal("59.99"), 85, LocalDate.of(2023, 8, 3), "#dc2626"),
                new GameSeed("Hollow Knight", "Team Cherry", "Digital license for the hand-drawn 2D action adventure in Hallownest.", "Indie", new BigDecimal("14.99"), 200, LocalDate.of(2017, 2, 24), "#38bdf8"),
                new GameSeed("Hades II", "Supergiant Games", "Digital copy of the rogue-like dungeon crawler battling the Titan of Time.", "Action", new BigDecimal("29.99"), 150, LocalDate.of(2024, 5, 6), "#10b981"),
                new GameSeed("Cyberpunk 2077", "CD PROJEKT RED", "Digital PC copy set in Night City with full single-player story campaign.", "Action", new BigDecimal("49.99"), 95, LocalDate.of(2020, 12, 10), "#eab308"),
                new GameSeed("Stardew Valley", "ConcernedApe", "Digital license for the cozy farming, crafting, and town-life simulation.", "Simulation", new BigDecimal("14.99"), 250, LocalDate.of(2016, 2, 26), "#22c55e"),
                new GameSeed("Sid Meier's Civilization VI", "Firaxis Games", "Digital copy of the turn-based historical 4X strategy game.", "Strategy", new BigDecimal("29.99"), 75, LocalDate.of(2016, 10, 21), "#6366f1"),
                new GameSeed("Outer Wilds", "Mobius Digital", "Digital PC key for the sci-fi exploration mystery inside a time-looped solar system.", "Adventure", new BigDecimal("24.99"), 110, LocalDate.of(2019, 5, 28), "#fb923c")
        );

        List<Product> products = seeds.stream().map((seed) -> toProduct(seed, defaultSeller)).toList();
        productRepo.saveAll(products);
        System.out.println("Seeded " + products.size() + " digital game copies.");
    }

    private Product toProduct(GameSeed seed, User seller) {
        Product product = new Product();
        product.setName(seed.name());
        product.setBrand(seed.brand());
        product.setDescription(seed.description());
        product.setCategory(seed.category());
        product.setPrice(seed.price());
        product.setStockQuantity(seed.stockQuantity());
        product.setProductAvailable(seed.stockQuantity() > 0);
        product.setReleaseDate(Date.from(seed.releaseDate().atStartOfDay(ZoneId.systemDefault()).toInstant()));
        product.setImageName(slugify(seed.name()) + ".svg");
        product.setImageType("image/svg+xml");
        product.setImageData(buildCoverSvg(seed).getBytes(StandardCharsets.UTF_8));
        if (seller != null) {
            product.setSeller(seller);
            product.setSellerUsername(seller.getUsername());
        }
        return product;
    }

    private String slugify(String value) {
        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }

    private String buildCoverSvg(GameSeed seed) {
        String title = escapeXml(seed.name());
        String brand = escapeXml(seed.brand());
        String genre = escapeXml(seed.category().toUpperCase(Locale.ROOT));
        String accent = escapeXml(seed.accentColor());

        return """
                <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
                  <defs>
                    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%%" stop-color="#0f172a"/>
                      <stop offset="100%%" stop-color="#1e293b"/>
                    </linearGradient>
                  </defs>
                  <rect width="800" height="600" fill="url(#bg)"/>
                  <circle cx="670" cy="120" r="170" fill="%s" fill-opacity="0.18"/>
                  <rect x="48" y="48" width="140" height="38" rx="19" fill="%s"/>
                  <text x="118" y="73" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#0f172a">%s</text>
                  <text x="48" y="340" font-family="Arial, sans-serif" font-size="44" font-weight="800" fill="#f8fafc">%s</text>
                  <text x="48" y="390" font-family="Arial, sans-serif" font-size="24" fill="#94a3b8">%s • Digital Copy</text>
                </svg>
                """.formatted(accent, accent, genre, title, brand);
    }

    private String escapeXml(String input) {
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
