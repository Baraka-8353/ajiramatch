package com.ajiramatch.model;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, length = 120)
    public String name;
    @Column(nullable = false, unique = true, length = 120)
    public String email;
    @Column(nullable = false)
    public String password;          // BCrypt hash
    @Column(nullable = false, length = 20)
    public String role;              // "graduate" | "employer" | "admin"
    @Column(nullable = false, columnDefinition = "boolean default false")
    public boolean suspended = false;
}
