package com.ajiramatch.model;

import jakarta.persistence.*;

@Entity
@Table(name = "employers")
public class Employer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "user_id", nullable = false, unique = true)
    public Long userId;
    @Column(name = "company_name", nullable = false, length = 150)
    public String companyName;
    @Column(length = 150)
    public String location;
}
