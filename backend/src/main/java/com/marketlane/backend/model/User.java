package com.marketlane.backend.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class User {

    private static final BigDecimal DEFAULT_CREDIT = new BigDecimal("1000.00");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String role = "ROLE_USER";

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal credit = DEFAULT_CREDIT;

    public User() {}

    public User(String username, String password) {
        this.username = username;
        this.password = password;
        this.role = "ROLE_USER";
        this.credit = DEFAULT_CREDIT;
    }

    public User(String username, String password, String role) {
        this.username = username;
        this.password = password;
        this.role = role;
        this.credit = DEFAULT_CREDIT;
    }

    @PrePersist
    protected void applyDefaults() {
        if (this.credit == null) {
            this.credit = DEFAULT_CREDIT;
        }
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public BigDecimal getCredit() { return credit; }
    public void setCredit(BigDecimal credit) { this.credit = credit; }
}
